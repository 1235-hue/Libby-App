import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import service from '../service.mjs';
import { setAppInput } from './runtime-input';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/http-exception.filter';

async function bootstrap(): Promise<void> {
  const input = service.input();
  setAppInput({
    frontendOrigin: input.frontendOrigin,
    jwtAccessSecret: input.jwtAccessSecret.expose(),
  });
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const origins = input.frontendOrigin
    .split(',')
    .map((origin: string) => origin.trim())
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

  await app.listen(service.port(), '0.0.0.0');
}

void bootstrap();
