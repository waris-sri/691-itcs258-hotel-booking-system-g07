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
    description: 'Filter by room name',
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
  max_capacity?: number;
}
