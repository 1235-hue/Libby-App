import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import service from './service.mjs';
import { HttpExceptionFilter } from './common/http-exception.filter';

async function bootstrap(): Promise<void> {
  // Compute: configuration arrives through the service, not from files.
  const loaded = service.load() as any;
  const serviceInput = service.input() as any;
  process.env.FRONTEND_ORIGIN = serviceInput.FRONTEND_ORIGIN;
  process.env.JWT_ACCESS_SECRET = serviceInput.JWT_ACCESS_SECRET.expose();
  process.env.DATABASE_URL = loaded.db.url;
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const origins = config
    .getOrThrow<string>('FRONTEND_ORIGIN')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const defaultSecurityHeaders = helmet();
  const docsSecurityHeaders = helmet({ contentSecurityPolicy: false });

  app.use((request: Request, response: Response, next: NextFunction) => {
    const isSwaggerUi =
      request.path === '/api/v1/docs' ||
      request.path.startsWith('/api/v1/docs/');
    const securityHeaders = isSwaggerUi
      ? docsSecurityHeaders
      : defaultSecurityHeaders;
    securityHeaders(request, response, next);
  });
  app.enableCors({ origin: origins, credentials: true });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('LibbyApp API')
    .setDescription('REST API for the LibbyApp social reading platform.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
    { useGlobalPrefix: true },
  );
  app.enableShutdownHooks();

  await app.listen(service.port());
}

void bootstrap();
