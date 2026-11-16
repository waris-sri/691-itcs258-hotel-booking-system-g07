import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { user_type } from '@prisma/client';

describe('BookingsController', () => {
  let controller: BookingsController;
  const bookingsService = {
    updateBooking: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new BookingsController(
      bookingsService as unknown as BookingsService
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it.each([
    [
      { user_id: 'U001', role: user_type.Regular },
      { check_in_datetime: '2026-08-01T10:00:00Z' },
    ],
    [{ user_id: 'A001', role: user_type.Admin }, { status: 'Approved' }],
  ])(
    'passes the update actor and payload to the service',
    async (actor, dto) => {
      const result = { booking_id: 'B001' };
      bookingsService.updateBooking.mockResolvedValue(result);

      await expect(
        controller.updateBooking('B001', dto as any, { user: actor })
      ).resolves.toBe(result);
      expect(bookingsService.updateBooking).toHaveBeenCalledWith(
        'B001',
        dto,
        actor
      );
    }
  );
});
