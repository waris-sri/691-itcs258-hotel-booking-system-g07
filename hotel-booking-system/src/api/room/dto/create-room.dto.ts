import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRoomDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @IsNumber()
  @IsNotEmpty()
  capacity!: number;

  @IsNumber()
  @IsNotEmpty()
  price_per_night!: number;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  description!: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  image_url!: string;

  @IsBoolean()
  @IsOptional()
  is_active!: boolean;
}