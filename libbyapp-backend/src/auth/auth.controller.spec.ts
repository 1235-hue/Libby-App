import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

const allowedOrigin = 'https://reader.example.test';

function createController() {
  const auth = {
    register: jest.fn().mockResolvedValue({
      user: { id: 'reader-id' },
      verificationRequired: true,
    }),
    login: jest.fn().mockResolvedValue({
      user: { id: 'reader-id' },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    }),
    refresh: jest.fn().mockResolvedValue({
      accessToken: 'next-access-token',
      refreshToken: 'next-refresh-token',
    }),
    logout: jest.fn().mockResolvedValue({ success: true }),
  };
  const config = {
    getOrThrow: jest.fn((key: string) =>
      key === 'FRONTEND_ORIGIN'
        ? `http://localhost:5173,${allowedOrigin}`
        : 30,
    ),
  };
  const response = {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  };
  const controller = new AuthController(
    auth as unknown as AuthService,
    config as unknown as ConfigService,
  );
  return {
    controller,
    auth,
    response: response as unknown as Response,
    cookie: response.cookie,
    clearCookie: response.clearCookie,
  };
}

describe('AuthController browser refresh-token transport', () => {
  it('does not establish a session before email verification', async () => {
    const { controller, auth, response, cookie } = createController();

    await expect(
      controller.register(
        {
          email: 'reader@example.test',
          username: 'reader_one',
          displayName: 'Reader One',
          password: 'a-password-long-enough',
          confirmPassword: 'a-password-long-enough',
        } as RegisterDto,
        { headers: { origin: allowedOrigin } } as Request,
      ),
    ).resolves.toMatchObject({ verificationRequired: true });

    expect(auth.register).toHaveBeenCalled();
    expect(cookie).not.toHaveBeenCalled();
    expect(response.clearCookie).not.toHaveBeenCalled();
  });

  it('sets an HttpOnly cookie and omits the refresh token from browser login JSON', async () => {
    const { controller, response, cookie } = createController();
    const request = { headers: { origin: allowedOrigin } } as Request;

    const result = await controller.login(
      { email: 'reader@example.test', password: 'a-password' } as LoginDto,
      request,
      response,
    );

    expect(result).toEqual({
      user: { id: 'reader-id' },
      accessToken: 'access-token',
    });
    expect(cookie).toHaveBeenCalledWith(
      'libbyapp_refresh',
      'refresh-token',
      expect.objectContaining({
        httpOnly: true,
        maxAge: 30 * 24 * 60 * 60 * 1000,
      }),
    );
  });

  it('returns refresh tokens to native clients without an Origin header', async () => {
    const { controller, response } = createController();

    await expect(
      controller.login(
        { email: 'reader@example.test', password: 'a-password' } as LoginDto,
        { headers: {} } as Request,
        response,
      ),
    ).resolves.toMatchObject({ refreshToken: 'refresh-token' });
  });

  it('uses only the HttpOnly cookie for allowed browser refresh requests', async () => {
    const { controller, auth, response } = createController();

    const result = await controller.refresh(
      { refreshToken: 'body-token' } as RefreshTokenDto,
      {
        headers: { origin: allowedOrigin },
        cookies: { libbyapp_refresh: 'cookie-token' },
      } as unknown as Request & { cookies: Record<string, string> },
      response,
    );

    expect(auth.refresh).toHaveBeenCalledWith('cookie-token');
    expect(result).toEqual({ accessToken: 'next-access-token' });
  });

  it('rejects cookie-based auth requests from unconfigured origins', async () => {
    const { controller, auth, response } = createController();

    await expect(
      controller.login(
        { email: 'reader@example.test', password: 'a-password' } as LoginDto,
        { headers: { origin: 'https://attacker.example.test' } } as Request,
        response,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(auth.login).not.toHaveBeenCalled();
  });
});
