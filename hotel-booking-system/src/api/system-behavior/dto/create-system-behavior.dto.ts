import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSystemBehaviorDto {
  @ApiProperty({
    description: 'Behavior configuration key',
    example: 'MAX_LOGIN_ATTEMPTS',
  })
  @IsString()
  @IsNotEmpty()
  key!: string;

  @ApiProperty({ description: 'Behavior setting value', example: '5' })
  @IsString()
  @IsNotEmpty()
  value!: string;

  @ApiProperty({
    description: 'Category or domain of system behavior',
    example: 'SECURITY',
  })
  @IsString()
  @IsNotEmpty()
  category!: string;

  @ApiPropertyOptional({
    description: 'Is this behavior setting active',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
