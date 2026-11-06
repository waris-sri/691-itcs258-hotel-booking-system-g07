import { IsEnum } from 'class-validator';
import { room_status } from '@prisma/client';

export class UpdateBookingDto {
  @IsEnum(room_status)
  status!: room_status;
}
