import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  const mockPrismaService = {
    $queryRaw: jest.fn(),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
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

  it('/ (GET)', () => {
    return request(app.getHttpServer()).get('/').expect(200).expect('Hello World!');
  });

  describe('/health (GET)', () => {
    it('should return 200 and healthy status when database is reachable', async () => {
      mockPrismaService.$queryRaw.mockResolvedValue([1]);

      const response = await request(app.getHttpServer()).get('/health').expect(200);

      expect(response.body).toEqual({
        status: 'ok',
        database: 'connected',
        framework: 'nestjs',
      });
    });

    it('should return 503 when database query fails', async () => {
      mockPrismaService.$queryRaw.mockRejectedValue(new Error('Connection error'));

      const response = await request(app.getHttpServer()).get('/health').expect(503);

      expect(response.body).toEqual({
        status: 'error',
        database: 'unavailable',
        framework: 'nestjs',
      });
    });
  });
});
