import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserStatus } from '../database/prisma-client';
import { isUUID } from 'class-validator';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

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
      .create({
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
        },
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

    const tokens = await this.createSession(user.id, user.username);
    return { user, ...tokens };
  }

  async login(input: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
    });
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
    const session = await this.prisma.authSession.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });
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
    const rotated = await this.prisma.authSession.updateMany({
      where: { id: session.id, refreshTokenHash: session.refreshTokenHash },
      data: {
        refreshTokenHash: nextHash,
        expiresAt: this.refreshExpiry(),
        lastUsedAt: new Date(),
      },
    });
    if (rotated.count !== 1) {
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
    const session = await this.prisma.authSession.findUnique({
      where: { id: sessionId },
    });
    if (
      !session ||
      session.revokedAt ||
      !(await argon2.verify(session.refreshTokenHash, secret))
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    await this.prisma.authSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  private async createSession(userId: string, username: string) {
    const secret = randomBytes(48).toString('base64url');
    const session = await this.prisma.authSession.create({
      data: {
        userId,
        refreshTokenHash: await argon2.hash(secret),
        expiresAt: this.refreshExpiry(),
      },
      select: { id: true },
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
