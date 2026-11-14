import { ApiProperty } from '@nestjs/swagger';

export class SearchAndFilter {
  @ApiProperty({ description: 'Saved search query ID', example: 'sf_98765' })
  id!: string;

  @ApiProperty({
    description: 'User ID associated with the saved filter',
    example: 'usr_001',
  })
  userId!: string;

  @ApiProperty({
    description: 'Name assigned to this saved search filter',
    example: 'Large Meeting Rooms',
  })
  name!: string;

  @ApiProperty({
    description: 'Saved search filter parameters JSON',
    example: { minCapacity: 20, maxPrice: 200 },
  })
  filterCriteria!: Record<string, any>;

  @ApiProperty({
    description: 'Timestamp when filter was saved',
    example: '2026-01-01T00:00:00.000Z',
  })
  createdAt!: Date;
}
