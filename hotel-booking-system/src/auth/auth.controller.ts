import {
  Body,
  Controller,
  ForbiddenException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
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
import { JwtAuthGuard } from './guards/jwt.auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { user_type } from '@prisma/client';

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

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Log out user session' })
  @ApiResponse({
    status: 200,
    description: 'User logged out successfully.',
    schema: {
      example: { message: 'Logged out successfully' },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing, invalid, or revoked token.',
  })
  async logout(
    @Req()
    req: {
      token?: string;
      headers?: Record<string, string | string[] | undefined>;
    }
  ) {
    const authHeader = req.headers?.authorization;
    const token =
      req.token ||
      (typeof authHeader === 'string' ? authHeader.split(' ')[1] : undefined);
    if (token) {
      await this.authService.logout(token);
    }
    return { message: 'Logged out successfully' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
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
  @ApiResponse({
    status: 403,
    description:
      'Forbidden - Cannot update other users or modify role without Admin permissions.',
  })
  @ApiResponse({ status: 404, description: 'User with ID not found.' })
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @Req() req?: any
  ) {
    if (req?.user) {
      if (req.user.role !== user_type.Admin && req.user.user_id !== id) {
        throw new ForbiddenException('You can only update your own profile');
      }
      if (
        req.user.role !== user_type.Admin &&
        updateUserDto.role !== undefined
      ) {
        throw new ForbiddenException('Only Admins can change user roles');
      }
    }
    return this.authService.update(id, updateUserDto);
  }
}
