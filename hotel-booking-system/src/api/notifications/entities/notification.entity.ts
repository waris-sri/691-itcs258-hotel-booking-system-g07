import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { notification_event_type } from '@prisma/client';

export class NotificationEntity {
  @ApiProperty({ description: 'Notification ID', example: 'N001' })
  event_id!: string;

  @ApiProperty({
    description: 'Notification event type',
    enum: notification_event_type,
    example: 'Created',
  })
  event_type!: notification_event_type;

  @ApiProperty({
    description: 'Notification message',
    example: 'Booking status changed to Approved',
  })
  message!: string;

  @ApiPropertyOptional({ description: 'Booking ID', example: 'B001' })
  booking_id?: string | null;

  @ApiPropertyOptional({ description: 'User ID', example: 'U001' })
  user_id?: string | null;

  @ApiPropertyOptional({
    description: 'Created at',
    example: '2026-01-01T00:00:00.000Z',
  })
  created_at?: Date | null;
}
