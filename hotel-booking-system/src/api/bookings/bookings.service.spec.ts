import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  let service: BookingsService;
  const prisma = {
    booking: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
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

  it('updates only a booking status', async () => {
    prisma.booking.update.mockResolvedValue({
      booking_id: 'B001',
      status: 'Approved',
    });

    await expect(
      service.updateStatus('B001', { status: 'Approved' as any })
    ).resolves.toEqual({
      booking_id: 'B001',
      status: 'Approved',
    });
    expect(prisma.booking.update).toHaveBeenCalledWith({
      where: { booking_id: 'B001' },
      data: { status: 'Approved' },
    });
  });
});
