import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsNumber,
  IsDateString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SearchRoomsQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by room name (case-insensitive substring match)',
    example: 'Deluxe',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Check-in datetime (ISO string)',
    example: '2026-12-01T14:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  check_in_datetime?: string;

  @ApiPropertyOptional({
    description: 'Check-out datetime (ISO string)',
    example: '2026-12-05T12:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  check_out_datetime?: string;

  @ApiPropertyOptional({
    description: 'Minimum seating/guest capacity',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  min_capacity?: number;

  @ApiPropertyOptional({
    description: 'Maximum seating/guest capacity',
    example: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  max_capacity?: number;

  @ApiPropertyOptional({
    description: 'Minimum price per night',
    example: 1000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  min_price?: number;

  @ApiPropertyOptional({
    description: 'Maximum price per night',
    example: 5000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  max_price?: number;
}
