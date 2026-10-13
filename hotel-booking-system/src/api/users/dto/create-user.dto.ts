import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { user_type } from '@prisma/client';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  email!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  password!: string;

  @IsEnum(user_type, {
    message: 'User type must be either Admin or Customer', // Optional custom error message)
  })
  @IsNotEmpty()
  role!: user_type;
}
