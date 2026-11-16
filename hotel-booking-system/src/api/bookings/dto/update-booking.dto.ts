import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { room_status } from '@prisma/client';
import { CreateBookingDto } from './create-booking.dto';

export class UpdateBookingDto extends PartialType(CreateBookingDto) {
  @ApiPropertyOptional({
    description:
      'New booking status (Admin only, except Regular self-cancellation)',
    enum: room_status,
    example: room_status.Approved,
  })
  @IsOptional()
  @IsEnum(room_status)
  status?: room_status;
}
