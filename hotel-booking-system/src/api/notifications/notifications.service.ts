import { Injectable, NotFoundException } from '@nestjs/common';
import { notification_event_type } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
// import { PrismaService } from '@prisma/client';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    prismaClient: PrismaService | any,
    eventType: notification_event_type,
    booking: { booking_id?: string; user_id?: string | null },
    linkBooking = true
  ) {
    const client = prismaClient || this.prisma;
    const message = `Booking ${booking.booking_id ?? ''} has been ${eventType.toLowerCase()}.`;

    return await client.notification_event.create({
      data: {
        event_type: eventType,
        message,
        booking_id: linkBooking ? booking.booking_id : null,
        user_id: booking.user_id ?? null,
      },
    });
  }

  async create(createNotificationDto: CreateNotificationDto) {
    return await this.prisma.notification_event.create({
      data: createNotificationDto,
    });
  }

  async findAll() {
    return await this.prisma.notification_event.findMany({
      orderBy: { created_at: 'desc' },
    });
  }

  async findOne(id: string) {
    const notification = await this.prisma.notification_event.findUnique({
      where: { event_id: id },
    });
    if (!notification) {
      throw new NotFoundException(
        `Notification event with ID "${id}" not found`
      );
    }
    return notification;
  }

  async update(id: string, updateNotificationDto: UpdateNotificationDto) {
    await this.findOne(id);
    return await this.prisma.notification_event.update({
      where: { event_id: id },
      data: updateNotificationDto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return await this.prisma.notification_event.delete({
      where: { event_id: id },
    });
  }
}
