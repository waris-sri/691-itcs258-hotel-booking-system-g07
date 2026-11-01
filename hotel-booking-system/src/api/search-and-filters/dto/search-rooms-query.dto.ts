import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class SearchRoomsQueryDto {
  @IsDateString({}, { message: 'check_in_datetime is required and must be an ISO date (e.g. 2026-11-05)' })
  check_in_datetime!: string;

  @IsDateString({}, { message: 'check_out_datetime is required and must be an ISO date (e.g. 2026-11-07)' })
  check_out_datetime!: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  min_capacity?: number;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  max_capacity?: number;

  @IsOptional() @IsString()
  name?: string;
}