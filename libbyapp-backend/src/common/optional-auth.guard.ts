import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { UserStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import type { AuthenticatedUser } from './auth.guard';

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<
      Request & { user?: AuthenticatedUser }
    >();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      return true;
    }
    let payload: AuthenticatedUser;
    try {
      payload = await this.jwt.verifyAsync<AuthenticatedUser>(
        authorization.slice('Bearer '.length),
      );
    } catch {
      return true;
    }
    if (
      !payload ||
      typeof payload !== 'object' ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.username !== 'string' ||
      !Number.isSafeInteger(payload.tokenVersion) ||
      payload.tokenVersion < 0
    ) {
      return true;
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { status: true, emailVerifiedAt: true, tokenVersion: true },
    });
    if (
      user?.status === UserStatus.ACTIVE &&
      user.emailVerifiedAt &&
      user.tokenVersion === payload.tokenVersion
    ) {
      request.user = payload;
    }
    return true;
  }
}
