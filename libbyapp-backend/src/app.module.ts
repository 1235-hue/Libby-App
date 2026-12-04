import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import Joi from 'joi';
import { appInput } from './runtime-input';
import { AuthModule } from './auth/auth.module';
import { AuthorsModule } from './authors/authors.module';
import { CategoriesModule } from './categories/categories.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { LibraryModule } from './library/library.module';
import { PlaylistsModule } from './playlists/playlists.module';
import { PublicationsModule } from '../publications.module';
import { ReadingProgressModule } from './reading-progress/reading-progress.module';
import { UsersModule } from './users/users.module';

const composerInput = () => ({
  FRONTEND_ORIGIN: appInput().frontendOrigin,
  JWT_ACCESS_SECRET: appInput().jwtAccessSecret,
});

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [composerInput],
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'test', 'production')
          .default('development'),
        PORT: Joi.number().port().default(3000),
        FRONTEND_ORIGIN: Joi.string().min(1).default(''),
        JWT_ACCESS_SECRET: Joi.string().min(1).default(''),
        JWT_ACCESS_TTL: Joi.string()
          .pattern(/^[1-9]\d*(ms|s|m|h|d|w|y)$/)
          .default('15m'),
        REFRESH_TOKEN_TTL_DAYS: Joi.number().integer().min(1).max(365).default(30),
        CLOUDINARY_CLOUD_NAME: Joi.string().allow('').default(''),
        CLOUDINARY_API_KEY: Joi.string().allow('').default(''),
        CLOUDINARY_API_SECRET: Joi.string().allow('').default(''),
        REDIS_URL: Joi.string().allow('').default(''),
        PAYMENT_PROVIDER: Joi.string().allow('').default(''),
        PAYMENT_API_KEY: Joi.string().allow('').default(''),
        PAYMENT_WEBHOOK_SECRET: Joi.string().allow('').default(''),
      }),
    }),
    DatabaseModule,
    HealthModule,
    AuthModule,
    UsersModule,
    AuthorsModule,
    PublicationsModule,
    CategoriesModule,
    PlaylistsModule,
    LibraryModule,
    ReadingProgressModule,
  ],
})
export class AppModule {}
