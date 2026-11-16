import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { user_type } from '@prisma/client';

export class User {
  @ApiProperty({ description: 'User unique identifier', example: 'U001' })
  user_id!: string;

  @ApiProperty({ description: 'Full name of the user', example: 'John Doe' })
  name!: string;

  @ApiProperty({
    description: 'Email address of the user',
    example: 'john.doe@example.com',
  })
  email!: string;

  @ApiPropertyOptional({
    enum: user_type,
    description: 'Role of the user',
    example: user_type.Regular,
  })
  role?: user_type | null;

  @ApiPropertyOptional({
    description: 'Account creation timestamp',
    example: '2026-01-01T00:00:00.000Z',
  })
  create_at?: Date | null;
}
