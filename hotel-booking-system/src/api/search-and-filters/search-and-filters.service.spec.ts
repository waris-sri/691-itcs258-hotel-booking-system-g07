import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { room_status } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SearchAndFiltersService } from './search-and-filters.service';

describe('SearchAndFiltersService', () => {
  let service: SearchAndFiltersService;

  const prismaMock = {
    room: { findMany: jest.fn() },
  };

  const whereOf = () => prismaMock.room.findMany.mock.calls[0][0].where;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        SearchAndFiltersService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    service = moduleRef.get(SearchAndFiltersService);
  });

  describe('basic search', () => {
    it('returns only active rooms, ordered by capacity ascending', async () => {
      const rooms = [{ room_id: 'R1' }, { room_id: 'R2' }];
      prismaMock.room.findMany.mockResolvedValue(rooms);

      const result = await service.searchAvailableRooms({});

      expect(result).toEqual(rooms);
      expect(prismaMock.room.findMany).toHaveBeenCalledTimes(1);
      expect(whereOf().is_active).toBe(true);
      expect(prismaMock.room.findMany.mock.calls[0][0].orderBy).toEqual({
        capacity: 'asc',
      });
    });

    it('adds no booking or name filter when no query params are given', async () => {
      await service.searchAvailableRooms({});

      expect(whereOf().booking).toBeUndefined();
      expect(whereOf().name).toBeUndefined();
    });
  });

  describe('name filter', () => {
    it('uses a case-insensitive contains filter', async () => {
      await service.searchAvailableRooms({ name: 'Deluxe' });

      expect(whereOf().name).toEqual({
        contains: 'Deluxe',
        mode: 'insensitive',
      });
    });
  });

  describe('capacity filter', () => {
    it('maps min/max capacity to gte/lte', async () => {
      await service.searchAvailableRooms({ min_capacity: 2, max_capacity: 10 });

      expect(whereOf().capacity).toEqual({ gte: 2, lte: 10 });
    });

    it('works with only min_capacity', async () => {
      await service.searchAvailableRooms({ min_capacity: 3 });

      expect(whereOf().capacity.gte).toBe(3);
      expect(whereOf().capacity.lte).toBeUndefined();
    });

    it('allows min_capacity equal to max_capacity', async () => {
      await service.searchAvailableRooms({ min_capacity: 4, max_capacity: 4 });

      expect(whereOf().capacity).toEqual({ gte: 4, lte: 4 });
    });
  });

  describe('availability (date range) filter', () => {
    const checkIn = '2026-12-01T14:00:00.000Z';
    const checkOut = '2026-12-05T12:00:00.000Z';

    it('excludes rooms that have an overlapping Pending/Approved/Paid booking', async () => {
      await service.searchAvailableRooms({
        check_in_datetime: checkIn,
        check_out_datetime: checkOut,
      });

      expect(whereOf().booking).toEqual({
        none: {
          status: {
            in: [room_status.Pending, room_status.Approved, room_status.Paid],
          },
          check_in_datetime: { lt: new Date(checkOut) },
          check_out_datetime: { gt: new Date(checkIn) },
        },
      });
    });

    it('does not let cancelled bookings block a room', async () => {
      await service.searchAvailableRooms({
        check_in_datetime: checkIn,
        check_out_datetime: checkOut,
      });

      expect(whereOf().booking.none.status.in).not.toContain(
        room_status.Cancelled
      );
    });

    it('ignores the availability filter when only check-in is given', async () => {
      await service.searchAvailableRooms({ check_in_datetime: checkIn });

      expect(whereOf().booking).toBeUndefined();
    });

    it('ignores the availability filter when only check-out is given', async () => {
      await service.searchAvailableRooms({ check_out_datetime: checkOut });

      expect(whereOf().booking).toBeUndefined();
    });
  });

  describe('validation', () => {
    it('throws BadRequestException when check-out is before check-in', () => {
      expect(() =>
        service.searchAvailableRooms({
          check_in_datetime: '2026-12-05T12:00:00.000Z',
          check_out_datetime: '2026-12-01T14:00:00.000Z',
        })
      ).toThrow(BadRequestException);
      expect(prismaMock.room.findMany).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when check-out equals check-in', () => {
      const same = '2026-12-01T14:00:00.000Z';

      expect(() =>
        service.searchAvailableRooms({
          check_in_datetime: same,
          check_out_datetime: same,
        })
      ).toThrow('check_out_datetime must be after check_in_datetime.');
    });

    it('throws BadRequestException when min_capacity > max_capacity', () => {
      expect(() =>
        service.searchAvailableRooms({ min_capacity: 10, max_capacity: 2 })
      ).toThrow('min_capacity cannot be greater than max_capacity.');
      expect(prismaMock.room.findMany).not.toHaveBeenCalled();
    });
  });
});
