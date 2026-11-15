import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsString } from 'class-validator';

export class CreateSearchAndFilterDto {
  @ApiProperty({
    description: 'Name of the saved search filter',
    example: 'Large Meeting Rooms',
  })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    description: 'Filter criteria object',
    example: { minCapacity: 20, maxPrice: 200 },
  })
  @IsObject()
  @IsNotEmpty()
  filterCriteria!: Record<string, any>;
}
