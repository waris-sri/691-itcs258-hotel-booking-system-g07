import { NotFoundException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  beforeEach(() => (service = new NotificationsService()));

  it('records created and cancelled events, filtered by user', () => {
    service.record('BOOKING_CREATED', 1, 10, 5);
    service.record('BOOKING_CANCELLED', 2, 11, 5);
    expect(service.findAll(1)).toHaveLength(1);
    expect(service.findAll()).toHaveLength(2);
  });

  it('throws NotFound for an unknown notification', () => {
    expect(() => service.markAsRead(99)).toThrow(NotFoundException);
  });
}); 