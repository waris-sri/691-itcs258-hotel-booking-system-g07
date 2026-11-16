import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsString } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({
    description: 'ID of the room to book',
    example: 'R001',
  })
  @IsString()
  @IsNotEmpty()
  room_id!: string;

  @ApiProperty({
    description: 'Booking check-in date and time in ISO 8601 format',
    example: '2026-12-01T15:00:00.000Z',
    format: 'date-time',
  })
  @IsDateString()
  @IsNotEmpty()
  check_in_datetime!: string;

  @ApiProperty({
    description: 'Booking check-out date and time in ISO 8601 format',
    example: '2026-12-05T11:00:00.000Z',
    format: 'date-time',
  })
  @IsDateString()
  @IsNotEmpty()
  check_out_datetime!: string;
}
