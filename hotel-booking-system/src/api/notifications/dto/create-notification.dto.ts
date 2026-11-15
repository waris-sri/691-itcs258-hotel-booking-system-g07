import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { notification_event_type } from '@prisma/client';

export class CreateNotificationDto {
  @ApiProperty({
    description: 'Event Notification Types',
    enum: notification_event_type,
    example: 'Created',
  })
  @IsEnum(notification_event_type)
  @IsNotEmpty()
  event_type!: notification_event_type;

  @ApiProperty({
    description: 'Notification Message',
    example: 'Booking status changed to Approved',
  })
  @IsString()
  @IsNotEmpty()
  message!: string;

  @ApiPropertyOptional({ description: 'ID of the booking', example: 'B001' })
  @IsString()
  @IsOptional()
  booking_id?: string;

  @ApiPropertyOptional({ description: 'ID of the user', example: 'U001' })
  @IsString()
  @IsOptional()
  user_id?: string;
}
