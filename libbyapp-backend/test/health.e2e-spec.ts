import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../src/database/prisma.service';
import { HealthController } from '../src/health/health.controller';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';
import request from 'supertest';

describe('Health endpoint (integration)', () => {
  let app: INestApplication;
  const queryRaw = jest.fn();

  beforeEach(async () => {
    queryRaw.mockReset();
    onst moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: { $queryRaw: queryRaw } }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobal                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   Filters(new HttpExceptionFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns readiness when PostgreSQL answers', async () => {
    queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ status: 'ok', database: 'ok' });
      });
  });

  it('reports database unavailability instead of a false healthy response', async () => {
    queryRaw.mockRejectedValue(new ServiceUnavailableException());
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(503)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          statusCode: 503,
          message: 'Database is unavailable',
          details: {
            status: 'error',
            database: 'unavailable',
          },
        });
      });
  });
});
