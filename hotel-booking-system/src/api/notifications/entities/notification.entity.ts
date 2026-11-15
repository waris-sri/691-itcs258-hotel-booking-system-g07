import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { notification_event_type } from '@prisma/client';

export class NotificationEntity {
  @ApiProperty({ description: 'ID ของการแจ้งเตือน', example: 'N001' })
  event_id!: string;

  @ApiProperty({
    description: 'ประเภทของ Event แจ้งเตือน',
    enum: notification_event_type,
    example: 'Created',
  })
  event_type!: notification_event_type;

  @ApiProperty({
    description: 'ข้อความแจ้งเตือน',
    example: 'Booking status changed to Approved',
  })
  message!: string;

  @ApiPropertyOptional({ description: 'ID ของการจอง', example: 'B001' })
  booking_id?: string | null;

  @ApiPropertyOptional({ description: 'ID ของผู้ใช้งาน', example: 'U001' })
  user_id?: string | null;

  @ApiPropertyOptional({
    description: 'เวลาที่สร้างรายการ',
    example: '2026-01-01T00:00:00.000Z',
  })
  created_at?: Date | null;
}
