import { IsDateString, IsNotEmpty, IsString } from 'class-validator';

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  room_id!: string;

  @IsDateString()
  check_in_datetime!: string;

  @IsDateString()
  check_out_datetime!: string;
}
