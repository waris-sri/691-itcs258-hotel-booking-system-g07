import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { user_type } from '@prisma/client';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  let service: BookingsService;
  const prisma = {
    booking: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  const regular = { user_id: 'U001', role: user_type.Regular };
  const admin = { user_id: 'A001', role: user_type.Admin };
  const booking = {
    booking_id: 'B001',
    room_id: 'R001',
    user_id: 'U001',
    check_in_datetime: new Date('2026-06-06T06:06:06Z'),
    check_out_datetime: new Date('2026-06-07T07:07:07Z'),
    status: 'Pending',
  };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new BookingsService(prisma as any);
  });

  it('rejects a check-out date/time that is not after check-in', async () => {
    await expect(
      service.create(
        {
          room_id: 'R001',
          check_in_datetime: '2026-06-06T06:06:06Z',
          check_out_datetime: '2026-06-06T06:06:06Z',
        },
        'U001'
      )
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.booking.findFirst).not.toHaveBeenCalled();
  });

  it('rejects a booking that overlaps an active booking', async () => {
    prisma.booking.findFirst.mockResolvedValue({ booking_id: 'B001' });
    await expect(
      service.create(
        {
          room_id: 'R001',
          check_in_datetime: '2026-06-06T06:06:06Z',
          check_out_datetime: '2026-07-07T07:07:07Z',
        },
        'U001'
      )
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it('creates an available booking for the authenticated user', async () => {
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockResolvedValue({
      booking_id: 'B053',
      user_id: 'U001',
    });
    await expect(
      service.create(
        {
          room_id: 'R001',
          check_in_datetime: '2026-06-06T06:06:06Z',
          check_out_datetime: '2026-07-07T07:07:07Z',
        },
        'U001'
      )
    ).resolves.toEqual({ booking_id: 'B053', user_id: 'U001' });
    expect(prisma.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ user_id: 'U001' }),
      })
    );
  });

  it('only returns a booking owned by the requesting user', async () => {
    prisma.booking.findFirst.mockResolvedValue(null);

    await expect(service.findOneForUser('B001', 'U001')).rejects.toBeInstanceOf(
      NotFoundException
    );
    expect(prisma.booking.findFirst).toHaveBeenCalledWith({
      where: { booking_id: 'B001', user_id: 'U001' },
    });
  });

  describe('updateBooking', () => {
    beforeEach(() => {
      prisma.booking.findUnique.mockResolvedValue(booking);
      prisma.booking.findFirst.mockResolvedValue(null);
      prisma.booking.update.mockImplementation(async ({ data }) => ({
        ...booking,
        ...data,
      }));
    });

    it('allows an Admin to update only the status', async () => {
      await expect(
        service.updateBooking('B001', { status: 'Approved' }, admin)
      ).resolves.toMatchObject({ status: 'Approved' });
      expect(prisma.booking.update).toHaveBeenCalledWith({
        where: { booking_id: 'B001' },
        data: { status: 'Approved' },
      });
      expect(prisma.booking.findFirst).not.toHaveBeenCalled();
    });

    it('allows an Admin to update dates and status together', async () => {
      await service.updateBooking(
        'B001',
        {
          check_in_datetime: '2026-08-01T10:00:00Z',
          check_out_datetime: '2026-08-03T10:00:00Z',
          status: 'Paid',
        },
        admin
      );

      expect(prisma.booking.update).toHaveBeenCalledWith({
        where: { booking_id: 'B001' },
        data: {
          check_in_datetime: new Date('2026-08-01T10:00:00Z'),
          check_out_datetime: new Date('2026-08-03T10:00:00Z'),
          status: 'Paid',
        },
      });
    });

    it('allows a Regular user to update their own dates only', async () => {
      await service.updateBooking(
        'B001',
        { check_in_datetime: '2026-06-06T12:00:00Z' },
        regular
      );

      expect(prisma.booking.update).toHaveBeenCalledWith({
        where: { booking_id: 'B001' },
        data: { check_in_datetime: new Date('2026-06-06T12:00:00Z') },
      });
    });

    it('allows a Regular user to cancel their own booking', async () => {
      await service.updateBooking('B001', { status: 'Cancelled' }, regular);

      expect(prisma.booking.update).toHaveBeenCalledWith({
        where: { booking_id: 'B001' },
        data: { status: 'Cancelled' },
      });
    });

    it('rejects a Regular user updating another user booking', async () => {
      prisma.booking.findUnique.mockResolvedValue({
        ...booking,
        user_id: 'U002',
      });

      await expect(
        service.updateBooking('B001', { status: 'Cancelled' }, regular)
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.booking.update).not.toHaveBeenCalled();
    });

    it('treats a booking without an owner as not owned', async () => {
      prisma.booking.findUnique.mockResolvedValue({
        ...booking,
        user_id: null,
      });

      await expect(
        service.updateBooking(
          'B001',
          { check_in_datetime: '2026-08-01T10:00:00Z' },
          regular
        )
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it.each(['Approved', 'Paid'])(
      'rejects a Regular user setting status to %s',
      async (status) => {
        await expect(
          service.updateBooking('B001', { status: status as any }, regular)
        ).rejects.toBeInstanceOf(ForbiddenException);
        expect(prisma.booking.update).not.toHaveBeenCalled();
      }
    );

    it('returns 404 when the booking does not exist', async () => {
      prisma.booking.findUnique.mockResolvedValue(null);

      await expect(
        service.updateBooking('missing', { status: 'Approved' }, admin)
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.booking.update).not.toHaveBeenCalled();
    });

    it('rejects an invalid date range', async () => {
      await expect(
        service.updateBooking(
          'B001',
          { check_out_datetime: '2026-06-06T06:06:06Z' },
          regular
        )
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.booking.findFirst).not.toHaveBeenCalled();
    });

    it('checks for overlap excluding the booking being updated', async () => {
      prisma.booking.findFirst.mockResolvedValue({ booking_id: 'B002' });

      await expect(
        service.updateBooking(
          'B001',
          { check_in_datetime: '2026-06-06T12:00:00Z' },
          regular
        )
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.booking.findFirst).toHaveBeenCalledWith({
        where: {
          room_id: 'R001',
          booking_id: { not: 'B001' },
          status: { not: 'Cancelled' },
          check_in_datetime: { lt: new Date('2026-06-07T07:07:07Z') },
          check_out_datetime: { gt: new Date('2026-06-06T12:00:00Z') },
        },
      });
    });

    it.each(['Cancelled', 'Paid'])(
      'rejects date edits for a %s booking',
      async (status) => {
        prisma.booking.findUnique.mockResolvedValue({ ...booking, status });

        await expect(
          service.updateBooking(
            'B001',
            { check_in_datetime: '2026-08-01T10:00:00Z' },
            admin
          )
        ).rejects.toBeInstanceOf(BadRequestException);
        expect(prisma.booking.findFirst).not.toHaveBeenCalled();
      }
    );

    it('rejects an empty update', async () => {
      await expect(
        service.updateBooking('B001', {}, regular)
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.booking.update).not.toHaveBeenCalled();
    });

    it('maps a concurrent deletion to 404', async () => {
      prisma.booking.update.mockRejectedValue({ code: 'P2025' });

      await expect(
        service.updateBooking('B001', { status: 'Approved' }, admin)
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
