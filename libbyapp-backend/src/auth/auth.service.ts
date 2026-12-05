import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { isUUID } from 'class-validator';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { UserStatus } from '../common/enums';
import { PrismaService } from '../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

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
  ) {}

  async register(input: RegisterDto) {
    const passwordHash = await argon2.hash(input.password);
    const user = await this.prisma.user
      .select('id', 'username', 'email')
      .create({
        email: input.email,
        username: input.username,
        passwordHash,
      })
      .catch((error: unknown) => {
        if (isUniqueViolation(error)) {
          throw new ConflictException('Email or username is already registered');
        }
        throw error;
      });

    await this.prisma.userProfile.create({
      userId: user.id,
      displayName: input.displayName,
    });
    await this.prisma.userPreference.create({ userId: user.id });

    const tokens = await this.createSession(user.id, user.username);
    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        profile: { displayName: input.displayName },
      },
      ...tokens,
    };
  }

  async login(input: LoginDto) {
    const user = await this.prisma.user
      .where({ email: input.email })
      .first();
    if (
      !user ||
      user.status !== UserStatus.ACTIVE ||
      !(await argon2.verify(user.passwordHash, input.password))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.createSession(user.id, user.username);
    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      ...tokens,
    };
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

  private async createSession(userId: string, username: string) {
    const secret = randomBytes(48).toString('base64url');
    const session = await this.prisma.authSession
      .select('id')
      .create({
        userId,
        refreshTokenHash: await argon2.hash(secret),
        expiresAt: this.refreshExpiry(),
      });
    return {
      accessToken: await this.jwt.signAsync({ sub: userId, username }),
      refreshToken: `${session.id}.${secret}`,
    };
  }

  private refreshExpiry(): Date {
    const days = this.config.getOrThrow<number>('REFRESH_TOKEN_TTL_DAYS');
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }
}
