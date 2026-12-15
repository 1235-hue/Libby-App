import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailService } from './email.service';
import { AuthGuard } from '../common/auth.guard';
import service from '../../service.mjs';
import { OptionalAuthGuard } from '../common/optional-auth.guard';

@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const input = service.input();
        return {
          secret: input.jwtSecret.expose(),
          signOptions: {
            expiresIn: config.getOrThrow<string>(
              'JWT_ACCESS_TTL',
            ) as JwtSignOptions['expiresIn'],
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, OptionalAuthGuard, EmailService],
  exports: [AuthGuard, OptionalAuthGuard, JwtModule],
})
export class AuthModule {}
