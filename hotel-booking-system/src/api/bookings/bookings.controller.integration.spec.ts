import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { user_type } from '@prisma/client';
import request from 'supertest';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { AllExceptionsFilter } from '../../common/filters/all-exceptions.filter';
import { PrismaService } from '../../prisma/prisma.service';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';

describe('BookingsController (Integration)', () => {
  let app: INestApplication;
  let actor: { user_id: string; role: user_type };
  let prisma: {
    booking: {
      create: jest.Mock;
      delete: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };

  const regular = { user_id: 'U001', role: user_type.Regular };
  const admin = { user_id: 'A001', role: user_type.Admin };
  const mockBooking = {
    booking_id: 'B001',
    room_id: 'R001',
    user_id: 'U001',
    check_in_datetime: new Date('2026-12-10T15:00:00Z'),
    check_out_datetime: new Date('2026-12-12T11:00:00Z'),
    status: 'Pending',
  };

  beforeAll(async () => {
    prisma = {
      booking: {
        create: jest.fn(),
        delete: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [BookingsController],
      providers: [
        BookingsService,
        RolesGuard,
        Reflector,
        { provide: PrismaService, useValue: prisma },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: any) => {
          context.switchToHttp().getRequest().user = actor;
          return true;
        },
      })
      .overrideInterceptor(CacheInterceptor)
      .useValue({ intercept: (_context: any, next: any) => next.handle() })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true })
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(() => {
    jest.resetAllMocks();
    actor = regular;
  });

  describe('POST /bookings', () => {
    const payload = {
      room_id: 'R001',
      check_in_datetime: '2026-12-10T15:00:00Z',
      check_out_datetime: '2026-12-12T11:00:00Z',
    };

    it('creates a Pending booking for the authenticated Regular user', async () => {
      prisma.booking.findFirst.mockResolvedValue(null);
      prisma.booking.create.mockResolvedValue(mockBooking);

      const response = await request(app.getHttpServer())
        .post('/bookings')
        .send(payload)
        .expect(201);

      expect(response.body.status).toBe('Pending');
      expect(prisma.booking.create).toHaveBeenCalledWith({
        data: {
          room_id: 'R001',
          user_id: 'U001',
          check_in_datetime: new Date(payload.check_in_datetime),
          check_out_datetime: new Date(payload.check_out_datetime),
        },
      });
    });

    it('returns 400 when check-in is not before check-out', async () => {
      await request(app.getHttpServer())
        .post('/bookings')
        .send({ ...payload, check_out_datetime: payload.check_in_datetime })
        .expect(400);
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });

    it('returns 409 when the room is already booked for the dates', async () => {
      prisma.booking.findFirst.mockResolvedValue({ booking_id: 'B002' });

      await request(app.getHttpServer())
        .post('/bookings')
        .send(payload)
        .expect(409);
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });
  });

  describe('GET /bookings', () => {
    it('allows an Admin to retrieve all bookings', async () => {
      actor = admin;
      prisma.booking.findMany.mockResolvedValue([mockBooking]);

      const response = await request(app.getHttpServer())
        .get('/bookings')
        .expect(200);

      expect(response.body).toEqual([
        expect.objectContaining({ booking_id: 'B001' }),
      ]);
    });

    it('rejects a Regular user', async () => {
      await request(app.getHttpServer()).get('/bookings').expect(403);
      expect(prisma.booking.findMany).not.toHaveBeenCalled();
    });
  });

  describe('GET /bookings/my-bookings', () => {
    it('returns only the authenticated user’s bookings', async () => {
      prisma.booking.findMany.mockResolvedValue([mockBooking]);

      const response = await request(app.getHttpServer())
        .get('/bookings/my-bookings')
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(prisma.booking.findMany).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        orderBy: { created_at: 'desc' },
      });
    });
  });

  describe('GET /bookings/my-bookings/:bookingId', () => {
    it('returns 404 when the booking is not owned by the caller', async () => {
      prisma.booking.findFirst.mockResolvedValue(null);

      await request(app.getHttpServer())
        .get('/bookings/my-bookings/B002')
        .expect(404);
      expect(prisma.booking.findFirst).toHaveBeenCalledWith({
        where: { booking_id: 'B002', user_id: 'U001' },
      });
    });
  });

  describe('GET /bookings/booking/:bookingId', () => {
    it('allows an Admin to retrieve any booking without an owner filter', async () => {
      actor = admin;
      prisma.booking.findFirst.mockResolvedValue(mockBooking);

      const response = await request(app.getHttpServer())
        .get('/bookings/booking/B001')
        .expect(200);

      expect(response.body.booking_id).toBe('B001');
      expect(prisma.booking.findFirst).toHaveBeenCalledWith({
        where: { booking_id: 'B001' },
      });
    });

    it('returns 404 when the booking does not exist', async () => {
      actor = admin;
      prisma.booking.findFirst.mockResolvedValue(null);

      await request(app.getHttpServer())
        .get('/bookings/booking/missing')
        .expect(404);
    });

    it('rejects a Regular user', async () => {
      await request(app.getHttpServer())
        .get('/bookings/booking/B001')
        .expect(403);
      expect(prisma.booking.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('GET /bookings/:userId', () => {
    it('allows an Admin to retrieve bookings for a specified user', async () => {
      actor = admin;
      prisma.booking.findMany.mockResolvedValue([mockBooking]);

      await request(app.getHttpServer()).get('/bookings/U001').expect(200);
      expect(prisma.booking.findMany).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        orderBy: { created_at: 'desc' },
      });
    });
  });

  describe('PATCH /bookings/:bookingId', () => {
    it('allows a Regular user to update their own dates', async () => {
      prisma.booking.findUnique.mockResolvedValue(mockBooking);
      prisma.booking.findFirst.mockResolvedValue(null);
      prisma.booking.update.mockResolvedValue({
        ...mockBooking,
        check_in_datetime: new Date('2026-12-09T15:00:00Z'),
      });

      await request(app.getHttpServer())
        .patch('/bookings/B001')
        .send({ check_in_datetime: '2026-12-09T15:00:00Z' })
        .expect(200);
      expect(prisma.booking.update).toHaveBeenCalledWith({
        where: { booking_id: 'B001' },
        data: { check_in_datetime: new Date('2026-12-09T15:00:00Z') },
      });
    });

    it('rejects a Regular user changing status to Approved', async () => {
      prisma.booking.findUnique.mockResolvedValue(mockBooking);

      await request(app.getHttpServer())
        .patch('/bookings/B001')
        .send({ status: 'Approved' })
        .expect(403);
      expect(prisma.booking.update).not.toHaveBeenCalled();
    });

    it('allows a Regular user to cancel their own booking', async () => {
      prisma.booking.findUnique.mockResolvedValue(mockBooking);
      prisma.booking.update.mockResolvedValue({
        ...mockBooking,
        status: 'Cancelled',
      });

      await request(app.getHttpServer())
        .patch('/bookings/B001')
        .send({ status: 'Cancelled' })
        .expect(200);
      expect(prisma.booking.update).toHaveBeenCalledWith({
        where: { booking_id: 'B001' },
        data: { status: 'Cancelled' },
      });
    });

    it('allows an Admin to update status', async () => {
      actor = admin;
      prisma.booking.findUnique.mockResolvedValue(mockBooking);
      prisma.booking.update.mockResolvedValue({
        ...mockBooking,
        status: 'Approved',
      });

      await request(app.getHttpServer())
        .patch('/bookings/B001')
        .send({ status: 'Approved' })
        .expect(200);
      expect(prisma.booking.update).toHaveBeenCalledWith({
        where: { booking_id: 'B001' },
        data: { status: 'Approved' },
      });
    });

    it('returns 404 for an unknown booking', async () => {
      prisma.booking.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .patch('/bookings/missing')
        .send({ status: 'Approved' })
        .expect(404);
    });

    it.each(['Paid', 'Cancelled'])(
      'returns 400 when changing dates on a %s booking',
      async (status) => {
        prisma.booking.findUnique.mockResolvedValue({ ...mockBooking, status });

        await request(app.getHttpServer())
          .patch('/bookings/B001')
          .send({ check_in_datetime: '2026-12-09T15:00:00Z' })
          .expect(400);
      }
    );
  });

  describe('DELETE /bookings/:bookingId', () => {
    beforeEach(() => {
      actor = admin;
    });

    it('allows an Admin to delete a booking', async () => {
      prisma.booking.delete.mockResolvedValue(mockBooking);

      await request(app.getHttpServer()).delete('/bookings/B001').expect(200);
      expect(prisma.booking.delete).toHaveBeenCalledWith({
        where: { booking_id: 'B001' },
      });
    });

    it('returns 404 when the booking does not exist', async () => {
      prisma.booking.delete.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer())
        .delete('/bookings/missing')
        .expect(404);
    });
  });

  it('maps a Prisma connection failure to 503 without crashing the app', async () => {
    actor = admin;
    prisma.booking.findMany.mockRejectedValue(
      Object.assign(new Error('connection refused'), { code: 'ECONNREFUSED' })
    );

    await request(app.getHttpServer()).get('/bookings').expect(503);

    prisma.booking.findMany.mockResolvedValue([]);
    await request(app.getHttpServer()).get('/bookings').expect(200);
  });
});
