import { Body, Controller, Param, Patch, Post } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { CreateUserDto } from '../api/users/dto/create-user.dto';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { UpdateUserDto } from '../api/users/dto/update-user.dto';
import { User } from '../api/users/entities/user.entity';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user account' })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully.',
    type: User,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Failed to create user or invalid input.',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - User with email already exists.',
  })
  async register(@Body() registerUserDto: CreateUserDto) {
    return this.authService.register(registerUserDto);
  }

  @Post('login')
  @ApiOperation({
    summary: 'Log in with email and password to obtain JWT access token',
  })
  @ApiBody({
    type: LoginDto,
    description: 'User login credentials with email and password',
    examples: {
      regularUser: {
        summary: 'Regular Customer Login',
        description: 'Login example for a standard hotel guest',
        value: {
          email: 'john.doe@example.com',
          password: 'SecurePassword123!',
        },
      },
      adminUser: {
        summary: 'Admin User Login',
        description: 'Login example for hotel administrator',
        value: {
          email: 'admin@hotel.com',
          password: 'AdminPassword123!',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'User authenticated successfully.',
    schema: {
      example: {
        access_token:
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VybmFtZSI6ImpvaG4uZG9lQGV4YW1wbGUuY29tIiwic3ViIjoiVTAwMSIsInJvbGUiOiJSZWd1bGFyIiwiaWF0IjoxNzAwMDAwMDAwfQ.signature',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Incorrect password.',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - User not found or invalid input.',
  })
  async login(@Body() loginUserDto: LoginDto) {
    return this.authService.login(loginUserDto);
  }

  @Patch('update/:id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update user authentication and profile details by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'User unique identifier',
    example: 'U001',
  })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully.',
    type: User,
  })
  @ApiResponse({ status: 404, description: 'User with ID not found.' })
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.authService.update(id, updateUserDto);
  }
}
