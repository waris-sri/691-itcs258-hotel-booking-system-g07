import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { SearchAndFiltersController } from '../src/api/search-and-filters/search-and-filters.controller';
import { SearchAndFiltersService } from '../src/api/search-and-filters/search-and-filters.service';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/prisma/prisma.service';

interface RoomFindManyWhere {
  capacity?: { gte?: number; lte?: number };
  name?: { contains?: string; mode?: string };
  booking?: { none: { check_in_datetime: { lt: Date } } };
  foo?: unknown;
  [key: string]: unknown;
}

interface TestRoom {
  room_id: string;
  name: string;
  capacity: number;
}

interface NestErrorResponse {
  statusCode: number;
  message: string | string[];
  error?: string;
}

describe('Search and Filters (e2e)', () => {
  let app: INestApplication<App>;

  const room = { findMany: jest.fn() };

  const whereOf = (): RoomFindManyWhere =>
    (room.findMany.mock.calls[0] as [{ where: RoomFindManyWhere }])[0].where;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [],
      controllers: [SearchAndFiltersController],
      providers: [
        SearchAndFiltersService,
        { provide: PrismaService, useValue: { room } },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true })
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    room.findMany.mockResolvedValue([]);
  });

  describe('GET /search-and-filters/rooms (success)', () => {
    it('returns matching rooms', async () => {
      const rooms: TestRoom[] = [
        { room_id: 'R1', name: 'Deluxe 101', capacity: 2 },
      ];
      room.findMany.mockResolvedValue(rooms);

      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .expect(200);

      expect(res.body).toEqual(rooms);
    });

    it('returns 200 with an empty list when nothing matches', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ name: 'does-not-exist' })
        .expect(200);

      expect(res.body).toEqual([]);
    });

    it('converts query strings to numbers and passes the filters to the service', async () => {
      await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ name: 'Deluxe', min_capacity: '2', max_capacity: '10' })
        .expect(200);

      expect(whereOf().capacity).toEqual({ gte: 2, lte: 10 });
      expect(whereOf().name).toEqual({
        contains: 'Deluxe',
        mode: 'insensitive',
      });
    });

    it('applies the availability filter when both dates are given', async () => {
      await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({
          check_in_datetime: '2026-12-01T14:00:00.000Z',
          check_out_datetime: '2026-12-05T12:00:00.000Z',
        })
        .expect(200);

      expect(whereOf().booking).toBeDefined();
      expect(whereOf().booking?.none.check_in_datetime.lt).toEqual(
        new Date('2026-12-05T12:00:00.000Z')
      );
    });

    it('ignores unknown query params (whitelist)', async () => {
      await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ foo: 'bar' })
        .expect(200);

      expect(whereOf().foo).toBeUndefined();
    });
  });

  describe('GET /search-and-filters/rooms (validation errors)', () => {
    it('returns 400 when check-out is before check-in', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({
          check_in_datetime: '2026-12-05T12:00:00.000Z',
          check_out_datetime: '2026-12-01T14:00:00.000Z',
        })
        .expect(400);

      expect(res.body).toMatchObject({
        statusCode: 400,
        message: 'check_out_datetime must be after check_in_datetime.',
      });
      expect(room.findMany).not.toHaveBeenCalled();
    });

    it('returns 400 when min_capacity is greater than max_capacity', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ min_capacity: '10', max_capacity: '2' })
        .expect(400);

      expect(res.body).toMatchObject({
        statusCode: 400,
        message: 'min_capacity cannot be greater than max_capacity.',
      });
    });

    it('returns 400 when min_capacity is not a number', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ min_capacity: 'abc' })
        .expect(400);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(400);
      expect(Array.isArray(body.message)).toBe(true);
    });

    it('returns 400 when min_capacity is below 1', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ min_capacity: '0' })
        .expect(400);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(400);
      expect(Array.isArray(body.message)).toBe(true);
    });

    it('returns 400 when a date is not a valid ISO string', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ check_in_datetime: 'not-a-date' })
        .expect(400);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(400);
      expect(Array.isArray(body.message)).toBe(true);
    });
  });

  describe('GET /search-and-filters/rooms (server errors)', () => {
    it('returns a generic 500 when the database fails', async () => {
      room.findMany.mockRejectedValue(new Error('db down'));

      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .expect(500);

      expect(res.body).toMatchObject({
        statusCode: 500,
        message: 'Internal server error',
      });
    });
  });
});
