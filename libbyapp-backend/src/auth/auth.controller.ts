import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { AuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import type { Request, Response } from 'express';

@ApiTags('authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  private setRefreshCookie(response: Response, refreshToken: string) {
    response.cookie('libbyapp_refresh', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      path: '/api/v1/auth',
      maxAge:
        this.config.getOrThrow<number>('REFRESH_TOKEN_TTL_DAYS') *
        24 *
        60 *
        60 *
        1000,
    });
  }

  private isBrowserRequest(request: Request): boolean {
    const origin = request.headers.origin;
    if (!origin) return false;
    const allowedOrigins = this.config
      .getOrThrow<string>('FRONTEND_ORIGIN')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    if (!allowedOrigins.includes(origin)) {
      throw new ForbiddenException('Origin is not allowed');
    }
    return true;
  }

  private sessionResponse<T extends { refreshToken: string }>(
    result: T,
    isBrowser: boolean,
    response: Response,
  ): T | Omit<T, 'refreshToken'> {
    this.setRefreshCookie(response, result.refreshToken);
    if (!isBrowser) return result;
    const { refreshToken, ...browserResult } = result;
    void refreshToken;
    return browserResult;
  }

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Create a user account' })
  async register(
    @Body() input: RegisterDto,
    @Req() request: Request,
  ) {
    this.isBrowserRequest(request);
    return this.auth.register(input);
  }

  @Post('login')
  @ApiOperation({ summary: 'Sign in and create a refresh session' })
  async login(
    @Body() input: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const isBrowser = this.isBrowserRequest(request);
    const result = await this.auth.login(input);
    return this.sessionResponse(result, isBrowser, response);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Rotate a refresh token and issue a new access token' })
  async refresh(
    @Body() input: RefreshTokenDto,
    @Req() request: Request & { cookies?: Record<string, string> },
    @Res({ passthrough: true }) response: Response,
  ) {
    const isBrowser = this.isBrowserRequest(request);
    const refreshToken = isBrowser
      ? request.cookies?.libbyapp_refresh
      : input.refreshToken ?? request.cookies?.libbyapp_refresh;
    if (!refreshToken) throw new UnauthorizedException('Refresh token required');
    const result = await this.auth.refresh(refreshToken);
    return this.sessionResponse(result, isBrowser, response);
  }

  @Post('logout')
  @ApiOperation({ summary: 'Revoke a refresh session' })
  async logout(
    @Body() input: RefreshTokenDto,
    @Req() request: Request & { cookies?: Record<string, string> },
    @Res({ passthrough: true }) response: Response,
  ) {
    const isBrowser = this.isBrowserRequest(request);
    const refreshToken = isBrowser
      ? request.cookies?.libbyapp_refresh
      : input.refreshToken ?? request.cookies?.libbyapp_refresh;
    const result = refreshToken
      ? await this.auth.logout(refreshToken)
      : { success: true as const };
    response.clearCookie('libbyapp_refresh', { path: '/api/v1/auth' });
    return result;
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.me(user.sub);
  }

  @Post('forgot-password')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Prepare a password reset without revealing account existence' })
  forgotPassword(@Body() input: ForgotPasswordDto) {
    return this.auth.forgotPassword(input);
  }

  @Post('resend-verification')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Resend an email verification message' })
  resendVerification(@Body() input: ForgotPasswordDto) {
    return this.auth.resendVerification(input);
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Reset a password using a valid reset token' })
  resetPassword(@Body() input: ResetPasswordDto) {
    return this.auth.resetPassword(input);
  }

  @Post(['verify', 'verify-email'])
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Verify an account email using its single-use token' })
  verifyEmail(@Body() input: VerifyEmailDto) {
    return this.auth.verifyEmail(input);
  }
}
