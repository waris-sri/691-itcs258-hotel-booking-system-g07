import { Injectable } from '@nestjs/common';
import { Prisma, notification_event_type } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

type Db = Pick<Prisma.TransactionClient, 'notification_event'>;

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Records a booking event in the notification_event table. */
  record(
    db: Db,
    type: notification_event_type,
    booking: { booking_id: string; user_id: string | null; room_id: string | null },
    linkToBooking = true, // false once the booking row has been deleted
  ) {
    const verb = type === 'Created' ? 'created' : type === 'Cancelled' ? 'cancelled' : 'updated';
    return db.notification_event.create({
      data: {
        event_type: type,
        booking_id: linkToBooking ? booking.booking_id : null,
        user_id: booking.user_id,
        message: `Booking ${booking.booking_id} for room ${booking.room_id} was ${verb}.`,
      },
    });
  }

  findForUser(userId: string) {
    return this.prisma.notification_event.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
    });
  }

  findAll() {
    return this.prisma.notification_event.findMany({ orderBy: { created_at: 'desc' } });
  }
}