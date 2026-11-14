import { ApiProperty } from '@nestjs/swagger';

export class SystemBehavior {
  @ApiProperty({ description: 'Unique identifier', example: 'sb_12345' })
  id!: string;

  @ApiProperty({
    description: 'Behavior configuration key',
    example: 'MAX_LOGIN_ATTEMPTS',
  })
  key!: string;

  @ApiProperty({ description: 'Behavior setting value', example: '5' })
  value!: string;

  @ApiProperty({
    description: 'Category or domain of system behavior',
    example: 'SECURITY',
  })
  category!: string;

  @ApiProperty({
    description: 'Is this behavior setting active',
    example: true,
  })
  isActive!: boolean;

  @ApiProperty({
    description: 'Timestamp when created',
    example: '2026-01-01T00:00:00.000Z',
  })
  createdAt!: Date;

  @ApiProperty({
    description: 'Timestamp when last updated',
    example: '2026-01-01T00:00:00.000Z',
  })
  updatedAt!: Date;
}
