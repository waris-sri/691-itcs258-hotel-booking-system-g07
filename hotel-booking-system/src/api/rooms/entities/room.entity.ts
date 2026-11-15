import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Room {
  @ApiProperty({
    description: 'Unique identifier for the room',
    example: 'R001',
  })
  room_id!: string;

  @ApiPropertyOptional({
    description: 'Room name or title',
    example: 'Deluxe Ocean View',
  })
  name?: string;

  @ApiProperty({ description: 'Maximum guest capacity', example: 2 })
  capacity!: number;

  @ApiProperty({ description: 'Nightly rate for the room', example: 1500 })
  price_per_night!: number;

  @ApiPropertyOptional({
    description: 'Room description and amenities',
    example: 'Spacious suite with balcony and sea view',
  })
  description?: string;

  @ApiPropertyOptional({
    description: 'Room image URL',
    example: 'https://example.com/images/room-deluxe.jpg',
  })
  image_url?: string;

  @ApiPropertyOptional({
    description: 'Room availability status',
    example: true,
    default: true,
  })
  is_active?: boolean;
}
