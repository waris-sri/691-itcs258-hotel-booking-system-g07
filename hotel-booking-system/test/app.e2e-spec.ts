import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  const mockPrismaService = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    $queryRaw: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('/ (GET)', async () => {
    const response = await request(app.getHttpServer()).get('/').expect(200);
    expect(response.text).toBe('Hello World!');
  });

  describe('/health (GET)', () => {
    it('returns 200 when database is healthy', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([{ 1: 1 }]);
      const response = await request(app.getHttpServer())
        .get('/health')
        .expect(200);

      expect(response.body).toEqual({
        status: 'ok',
        database: 'connected',
        framework: 'nestjs',
      });
      expect(mockPrismaService.$queryRaw).toHaveBeenCalled();
    });

    it('returns 503 when database is unavailable', async () => {
      mockPrismaService.$queryRaw.mockRejectedValueOnce(
        new Error('Database connection failed')
      );
      const response = await request(app.getHttpServer())
        .get('/health')
        .expect(503);

      expect(response.body).toEqual({
        status: 'error',
        database: 'unavailable',
        framework: 'nestjs',
      });
      expect(mockPrismaService.$queryRaw).toHaveBeenCalled();
    });
  });
});
