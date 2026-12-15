import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import Joi from 'joi';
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
import { MediaModule } from './media/media.module';
import { BookmarksModule } from './bookmarks/bookmarks.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { CreatorModule } from './creator/creator.module';
import { AdminModule } from './admin/admin.module';
import { PaymentsModule } from './payments/payments.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'test', 'production')
          .default('development'),
        PORT: Joi.number().port().default(3000),
        FRONTEND_ORIGIN: Joi.string().min(1).required(),
        MOBILE_APP_URL: Joi.string().uri().allow('').default(''),
        DATABASE_URL: Joi.string().uri({ scheme: ['postgres', 'postgresql'] }).required(),
        JWT_ACCESS_SECRET: Joi.string().min(32).required(),
        JWT_ACCESS_TTL: Joi.string()
          .pattern(/^[1-9]\d*(ms|s|m|h|d|w|y)$/)
          .default('15m'),
        REFRESH_TOKEN_TTL_DAYS: Joi.number().integer().min(1).max(365).default(30),
        JWT_SECRET: Joi.string().allow('').default(''),
        JWT_REFRESH_SECRET: Joi.string().allow('').default(''),
        EMAIL_PROVIDER: Joi.when('NODE_ENV', {
          is: 'production',
          then: Joi.string().valid('resend').required(),
          otherwise: Joi.string().valid('resend').allow('').default(''),
        }),
        EMAIL_API_KEY: Joi.when('EMAIL_PROVIDER', {
          is: 'resend',
          then: Joi.string().min(1).required(),
          otherwise: Joi.string().allow('').default(''),
        }),
        EMAIL_FROM: Joi.when('EMAIL_PROVIDER', {
          is: 'resend',
          then: Joi.string().email().required(),
          otherwise: Joi.string().allow('').default(''),
        }),
        EMAIL_ENCRYPTION_KEY: Joi.when('EMAIL_PROVIDER', {
          is: 'resend',
          then: Joi.string().pattern(/^[a-fA-F0-9]{64}$/).required(),
          otherwise: Joi.string().allow('').default(''),
        }),
        FRONTEND_URL: Joi.when('EMAIL_PROVIDER', {
          is: 'resend',
          then: Joi.when('NODE_ENV', {
            is: 'production',
            then: Joi.string().uri({ scheme: ['https'] }).required(),
            otherwise: Joi.string()
              .uri({ scheme: ['http', 'https'] })
              .required(),
          }),
          otherwise: Joi.string()
            .uri({ scheme: ['http', 'https'] })
            .allow('')
            .default(''),
        }),
        CLOUDINARY_CLOUD_NAME: Joi.string().allow('').default(''),
        CLOUDINARY_API_KEY: Joi.string().allow('').default(''),
        CLOUDINARY_API_SECRET: Joi.string().allow('').default(''),
        REDIS_URL: Joi.string().allow('').default(''),
        PAYMENT_PROVIDER: Joi.string().allow('').default(''),
        PAYMENT_API_KEY: Joi.string().allow('').default(''),
        PAYMENT_WEBHOOK_SECRET: Joi.when('NODE_ENV', {
          is: 'production',
          then: Joi.string().min(32).required(),
          otherwise: Joi.string().allow('').default(''),
        }),
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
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
    MediaModule,
    BookmarksModule,
    RecommendationsModule,
    CreatorModule,
    AdminModule,
    PaymentsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
