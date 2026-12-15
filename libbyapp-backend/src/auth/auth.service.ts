import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { isUUID } from 'class-validator';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { UserStatus } from '../common/enums';
import { PrismaService } from '../database/prisma.service';
import { EmailService, type AuthEmailTemplate } from './email.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';

/** True when the error is a Postgres unique violation (SQLSTATE 23505). */
function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'sqlState' in error &&
    (error as { sqlState?: unknown }).sqlState === '23505'
  );
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly email: EmailService,
  ) {}

  async register(input: RegisterDto) {
    if (input.password !== input.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }
    const passwordHash = await argon2.hash(input.password);
    const emailVerificationToken = randomBytes(32).toString('base64url');
    const user = await this.prisma
      .$transaction(async (transaction) => {
        const created = await transaction.user.create({
          data: {
            email: input.email,
            username: input.username,
            passwordHash,
            profile: { create: { displayName: input.displayName } },
            preferences: { create: {} },
          },
          select: {
            id: true,
            username: true,
            email: true,
            profile: { select: { displayName: true } },
            role: true,
          },
        });
        await transaction.emailVerificationToken.create({
          data: {
            userId: created.id,
            tokenHash: this.tokenDigest(emailVerificationToken),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        });
        if (this.email.isDeliveryEnabled()) {
          await this.email.enqueue(transaction, {
            userId: created.id,
            recipient: created.email,
            template: 'VERIFY_EMAIL',
            token: emailVerificationToken,
          });
        }
        return created;
      })
      .catch((error: unknown) => {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === 'P2002'
        ) {
          throw new ConflictException('Email or username is already registered');
        }
        throw error;
      });

    return {
      user,
      verificationRequired: true,
      ...(this.config.get('NODE_ENV') !== 'production' &&
      !this.email.isDeliveryEnabled()
        ? { developmentEmailVerificationToken: emailVerificationToken }
        : {}),
    };
  }

  async login(input: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: { profile: true },
    });
    if (
      !user ||
      user.status !== UserStatus.ACTIVE ||
      !(await argon2.verify(user.passwordHash, input.password))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.emailVerifiedAt) {
      throw new ForbiddenException('Please verify your email before signing in');
    }

    const tokens = await this.createSession(
      user.id,
      user.username,
      user.tokenVersion,
    );
    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        profile: user.profile,
      },
      ...tokens,
    };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        createdAt: true,
        profile: true,
        preferences: true,
      },
    });
    if (!user || user.status !== UserStatus.ACTIVE || !user.emailVerifiedAt) {
      throw new UnauthorizedException('Invalid or expired access token');
    }
    return user;
  }

  async forgotPassword(input: ForgotPasswordDto) {
    await this.performUniformRecoveryWork();
    const token = randomBytes(32).toString('base64url');
    const tokenHash = this.tokenDigest(token);
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true, email: true, status: true },
    });
    if (user?.status === UserStatus.ACTIVE) {
      await this.issueAuthEmailToken(
        user.id,
        'RESET_PASSWORD',
        token,
        tokenHash,
        60 * 60 * 1000,
      );
    }
    const response = {
      success: true,
      message: 'If the account exists, password reset instructions will be sent.',
    };
    return user?.status === UserStatus.ACTIVE &&
      this.config.get('NODE_ENV') !== 'production' &&
      !this.email.isDeliveryEnabled()
      ? { ...response, developmentResetToken: token }
      : response;
  }

  async resetPassword(input: ResetPasswordDto) {
    if (input.password !== input.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }
    const now = new Date();
    const reset = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: this.tokenDigest(input.token) },
      select: { id: true, userId: true, usedAt: true, expiresAt: true },
    });
    if (!reset || reset.usedAt || reset.expiresAt <= now) {
      throw new BadRequestException('Invalid or expired reset token');
    }
    const passwordHash = await argon2.hash(input.password);
    await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${reset.userId}::uuid FOR UPDATE
      `;
      const consumed = await transaction.passwordResetToken.updateMany({
        where: {
          id: reset.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) {
        throw new BadRequestException('Invalid or expired reset token');
      }
      await transaction.passwordResetToken.updateMany({
        where: { userId: reset.userId, id: { not: reset.id }, usedAt: null },
        data: { usedAt: now },
      });
      await transaction.emailOutbox.updateMany({
        where: {
          userId: reset.userId,
          template: 'RESET_PASSWORD',
          sentAt: null,
          failedAt: null,
        },
        data: { failedAt: now, tokenCiphertext: '' },
      });
      await transaction.user.update({
        where: { id: reset.userId },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
        },
      });
      await transaction.authSession.updateMany({
        where: { userId: reset.userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });
    return { success: true };
  }

  async verifyEmail(input: VerifyEmailDto) {
    const now = new Date();
    const verification = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash: this.tokenDigest(input.token) },
      select: { id: true, userId: true, usedAt: true, expiresAt: true },
    });
    if (
      !verification ||
      verification.usedAt ||
      verification.expiresAt <= now
    ) {
      throw new BadRequestException('Invalid or expired verification token');
    }
    await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${verification.userId}::uuid FOR UPDATE
      `;
      const consumed = await transaction.emailVerificationToken.updateMany({
        where: {
          id: verification.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) {
        throw new BadRequestException('Invalid or expired verification token');
      }
      await transaction.emailVerificationToken.updateMany({
        where: {
          userId: verification.userId,
          id: { not: verification.id },
          usedAt: null,
        },
        data: { usedAt: now },
      });
      await transaction.emailOutbox.updateMany({
        where: {
          userId: verification.userId,
          template: 'VERIFY_EMAIL',
          sentAt: null,
          failedAt: null,
        },
        data: { failedAt: now, tokenCiphertext: '' },
      });
      await transaction.user.update({
        where: { id: verification.userId },
        data: {
          emailVerifiedAt: now,
          tokenVersion: { increment: 1 },
        },
      });
      await transaction.authSession.updateMany({
        where: { userId: verification.userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });
    return { success: true };
  }

  async resendVerification(input: ForgotPasswordDto) {
    await this.performUniformRecoveryWork();
    const token = randomBytes(32).toString('base64url');
    const tokenHash = this.tokenDigest(token);
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true, email: true, emailVerifiedAt: true, status: true },
    });
    if (
      user &&
      user.status === UserStatus.ACTIVE &&
      !user.emailVerifiedAt
    ) {
      await this.issueAuthEmailToken(
        user.id,
        'VERIFY_EMAIL',
        token,
        tokenHash,
        24 * 60 * 60 * 1000,
      );
    }
    const response = {
      success: true,
      message: 'If the account requires verification, instructions will be sent.',
    };
    return user &&
      user.status === UserStatus.ACTIVE &&
      !user.emailVerifiedAt &&
      this.config.get('NODE_ENV') !== 'production' &&
      !this.email.isDeliveryEnabled()
      ? { ...response, developmentEmailVerificationToken: token }
      : response;
  }

  async refresh(refreshToken: string) {
    const [sessionId, secret, ...extra] = refreshToken.split('.');
    if (!sessionId || !secret || extra.length > 0 || !isUUID(sessionId)) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const session = await this.prisma.authSession
      .include('user')
      .first({ id: sessionId });
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.user.status !== UserStatus.ACTIVE ||
      !session.user.emailVerifiedAt ||
      !(await argon2.verify(session.refreshTokenHash, secret))
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const nextSecret = randomBytes(48).toString('base64url');
    const nextHash = await argon2.hash(nextSecret);
    const rotated = await this.prisma.authSession
      .where({ id: session.id, refreshTokenHash: session.refreshTokenHash })
      .updateAndCount({
        refreshTokenHash: nextHash,
        expiresAt: this.refreshExpiry(),
        lastUsedAt: new Date(),
      });
    if (rotated !== 1) {
      throw new UnauthorizedException('Refresh token has already been used');
    }

    return {
      accessToken: await this.jwt.signAsync({
        sub: session.user.id,
        username: session.user.username,
        tokenVersion: session.user.tokenVersion,
      }),
      refreshToken: `${session.id}.${nextSecret}`,
    };
  }

  async logout(refreshToken: string): Promise<{ success: true }> {
    const [sessionId, secret, ...extra] = refreshToken.split('.');
    if (!sessionId || !secret || extra.length > 0 || !isUUID(sessionId)) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const session = await this.prisma.authSession.first({ id: sessionId });
    if (
      !session ||
      session.revokedAt ||
      !(await argon2.verify(session.refreshTokenHash, secret))
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    await this.prisma.authSession
      .where({ id: session.id })
      .update({ revokedAt: new Date() });
    return { success: true };
  }

  private async createSession(
    userId: string,
    username: string,
    tokenVersion: number,
  ) {
    const secret = randomBytes(48).toString('base64url');
    const session = await this.prisma.authSession
      .select('id')
      .create({
        userId,
        refreshTokenHash: await argon2.hash(secret),
        expiresAt: this.refreshExpiry(),
      });
    return {
      accessToken: await this.jwt.signAsync({
        sub: userId,
        username,
        tokenVersion,
      }),
      refreshToken: `${session.id}.${secret}`,
    };
  }

  private async issueAuthEmailToken(
    userId: string,
    template: AuthEmailTemplate,
    token: string,
    tokenHash: string,
    lifetimeMs: number,
  ): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE
      `;
      const currentUser = await transaction.user.findUnique({
        where: { id: userId },
        select: { email: true, emailVerifiedAt: true, status: true },
      });
      if (
        !currentUser ||
        currentUser.status !== UserStatus.ACTIVE ||
        (template === 'VERIFY_EMAIL' && currentUser.emailVerifiedAt)
      ) {
        return;
      }
      const recentMessage = await transaction.emailOutbox.findFirst({
        where: {
          userId,
          template,
          createdAt: { gt: new Date(now.getTime() - 60_000) },
        },
        select: { id: true },
      });
      if (recentMessage) return;
      if (template === 'VERIFY_EMAIL') {
        await transaction.emailVerificationToken.updateMany({
          where: { userId, usedAt: null },
          data: { usedAt: now },
        });
        await transaction.emailVerificationToken.create({
          data: {
            userId,
            tokenHash,
            expiresAt: new Date(now.getTime() + lifetimeMs),
          },
        });
        await transaction.emailOutbox.updateMany({
          where: {
            userId,
            template,
            sentAt: null,
            failedAt: null,
          },
          data: { failedAt: now, tokenCiphertext: '' },
        });
      } else {
        await transaction.passwordResetToken.updateMany({
          where: { userId, usedAt: null },
          data: { usedAt: now },
        });
        await transaction.passwordResetToken.create({
          data: {
            userId,
            tokenHash,
            expiresAt: new Date(now.getTime() + lifetimeMs),
          },
        });
        await transaction.emailOutbox.updateMany({
          where: {
            userId,
            template,
            sentAt: null,
            failedAt: null,
          },
          data: { failedAt: now, tokenCiphertext: '' },
        });
      }
      if (this.email.isDeliveryEnabled()) {
        await this.email.enqueue(transaction, {
          userId,
          recipient: currentUser.email,
          template,
          token,
        });
      }
    });
  }

  private tokenDigest(token: string): string {
    return createHash('sha256').update(token, 'utf8').digest('hex');
  }

  private async performUniformRecoveryWork(): Promise<void> {
    await argon2.hash(randomBytes(32).toString('base64url'));
  }

  private refreshExpiry(): Date {
    const days = this.config.getOrThrow<number>('REFRESH_TOKEN_TTL_DAYS');
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }
}
