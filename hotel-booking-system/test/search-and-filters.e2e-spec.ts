import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { SearchAndFiltersController } from '../src/api/search-and-filters/search-and-filters.controller';
import { SearchAndFiltersService } from '../src/api/search-and-filters/search-and-filters.service';
import { SystemBehaviorModule } from '../src/api/system-behavior/system-behavior.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Search and Filters (e2e)', () => {
  let app: INestApplication;

  const room = { findMany: jest.fn() };

  const whereOf = () => room.findMany.mock.calls[0][0].where;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [SystemBehaviorModule],
      controllers: [SearchAndFiltersController],
      providers: [
        SearchAndFiltersService,
        { provide: PrismaService, useValue: { room } },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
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
    it('returns matching rooms in the standard envelope', async () => {
      const rooms = [{ room_id: 'R1', name: 'Deluxe 101', capacity: 2 }];
      room.findMany.mockResolvedValue(rooms);

      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toEqual(rooms);
    });

    it('returns 200 with an empty list when nothing matches', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ name: 'does-not-exist' })
        .expect(200);

      expect(res.body.data).toEqual([]);
    });

    it('converts query strings to numbers and passes the filters to the service', async () => {
      await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ name: 'Deluxe', min_capacity: '2', max_capacity: '10' })
        .expect(200);

      expect(whereOf().capacity).toEqual({ gte: 2, lte: 10 });
      expect(whereOf().name).toEqual({ contains: 'Deluxe', mode: 'insensitive' });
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
      expect(whereOf().booking.none.check_in_datetime.lt).toEqual(
        new Date('2026-12-05T12:00:00.000Z'),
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
        success: false,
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

      expect(res.body.message).toBe('min_capacity cannot be greater than max_capacity.');
    });

    it('returns 400 when min_capacity is not a number', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ min_capacity: 'abc' })
        .expect(400);

      expect(res.body.message).toContain('Invalid or incomplete data.');
      expect(res.body.errors[0].field).toBe('min_capacity');
    });

    it('returns 400 when min_capacity is below 1', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ min_capacity: '0' })
        .expect(400);

      expect(res.body.errors[0].field).toBe('min_capacity');
    });

    it('returns 400 when a date is not a valid ISO string', async () => {
      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .query({ check_in_datetime: 'not-a-date' })
        .expect(400);

      expect(res.body.errors[0].field).toBe('check_in_datetime');
    });
  });

  describe('GET /search-and-filters/rooms (server errors)', () => {
    it('returns a generic 500 when the database fails', async () => {
      room.findMany.mockRejectedValue(new Error('db down'));

      const res = await request(app.getHttpServer())
        .get('/search-and-filters/rooms')
        .expect(500);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Something went wrong on our side. Please try again later.');
    });
  });
});