import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateRoomDto {
  @ApiProperty({
    description: 'Room name or title',
    example: 'Deluxe Ocean View',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @ApiProperty({ description: 'Maximum guest capacity', example: 2 })
  @IsNumber()
  @IsNotEmpty()
  capacity!: number;

  @ApiProperty({ description: 'Nightly rate for the room', example: 1500 })
  @IsNumber()
  @IsNotEmpty()
  price_per_night!: number;

  @ApiPropertyOptional({
    description: 'Room description and amenities',
    example: 'Spacious suite with balcony and sea view',
    maxLength: 255,
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional({
    description: 'Image URL representing the room',
    example: 'https://example.com/images/room-deluxe.jpg',
    maxLength: 255,
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  image_url?: string;

  @ApiPropertyOptional({
    description: 'Whether the room is currently active',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
