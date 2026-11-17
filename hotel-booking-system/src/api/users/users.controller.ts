import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Redirect,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { Roles } from '../../auth/guards/roles.decorator';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { user_type } from '@prisma/client';
import { Public } from '../../auth/guards/public.decorator';
import { Throttle } from '@nestjs/throttler';
import { CacheInterceptor } from '@nestjs/cache-manager';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { User } from './entities/user.entity';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
@Throttle({ default: { limit: 200, ttl: 10 * 60 * 1000 } })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Public()
  @Post()
  @ApiOperation({ summary: 'Create a new user (redirects to /auth/register)' })
  @ApiResponse({
    status: 201,
    description: 'User created successfully.',
    type: User,
  })
  @ApiResponse({
    status: 307,
    description: 'Redirect to auth registration endpoint.',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - User cannot be created.',
  })
  @Redirect('/auth/register', 307)
  register() {
    this.usersService.register();
  }

  @Public()
  @Post('/login')
  @ApiOperation({ summary: 'Login user (redirects to /auth/login)' })
  @ApiResponse({ status: 307, description: 'Redirect to auth login endpoint.' })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid credentials.',
  })
  @Redirect('/auth/login', 307)
  login() {
    this.usersService.login();
  }

  @Public()
  @Post('/logout')
  @ApiOperation({ summary: 'Logout user (redirects to /auth/logout)' })
  @ApiResponse({
    status: 307,
    description: 'Redirect to auth logout endpoint.',
  })
  @Redirect('/auth/logout', 307)
  logout() {
    this.usersService.logout();
    return {
      url: '/auth/logout',
      statusCode: 307,
    };
  }

  @Roles(user_type.Admin)
  @Get()
  @UseInterceptors(CacheInterceptor)
  @ApiOperation({ summary: 'Retrieve all users' })
  @ApiResponse({ status: 200, description: 'List of all users.', type: [User] })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin access required.',
  })
  findAll() {
    return this.usersService.findAll();
  }

  @Roles(user_type.Admin)
  @Get('/admin')
  @UseInterceptors(CacheInterceptor)
  @ApiOperation({ summary: 'Retrieve all admin users' })
  @ApiResponse({
    status: 200,
    description: 'List of all admin users.',
    type: [User],
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin access required.',
  })
  @ApiResponse({ status: 404, description: 'Admin users not found.' })
  findAdmin() {
    return this.usersService.findAdmin();
  }

  @Get('/profile')
  @ApiOperation({ summary: 'Retrieve current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully.',
    type: User,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 404, description: 'User not found.' })
  findProfile(@Req() req) {
    return this.usersService.findProfile(req.user.user_id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({
    name: 'id',
    description: 'User unique identifier',
    example: 'U001',
  })
  @ApiResponse({
    status: 200,
    description: 'User found successfully.',
    type: User,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - You can only view your own user details.',
  })
  @ApiResponse({ status: 404, description: 'User not found.' })
  async findOne(@Param('id') id: string, @Req() req?: any) {
    const user = await this.usersService.findOne(id);
    if (
      req?.user &&
      req.user.role !== user_type.Admin &&
      req.user.user_id !== id
    ) {
      throw new ForbiddenException(
        'Forbidden - You can only view your own user details'
      );
    }
    return user;
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update user by ID (redirects to /auth/update/:id)',
  })
  @ApiParam({
    name: 'id',
    description: 'User unique identifier',
    example: 'U001',
  })
  @ApiBody({ type: UpdateUserDto, description: 'User fields to update' })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully.',
    type: User,
  })
  @ApiResponse({
    status: 307,
    description: 'Redirect to auth update endpoint.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Cannot update other users.',
  })
  @ApiResponse({ status: 404, description: 'User not found.' })
  @Redirect()
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @Req() req?: any
  ) {
    if (
      req?.user &&
      req.user.role !== user_type.Admin &&
      req.user.user_id !== id
    ) {
      throw new ForbiddenException('Forbidden - Cannot update other users');
    }
    await this.usersService.update(id);

    return {
      url: `/auth/update/${id}`,
      statusCode: 307,
    };
  }

  @Roles(user_type.Admin)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete user by ID' })
  @ApiParam({
    name: 'id',
    description: 'User unique identifier',
    example: 'U001',
  })
  @ApiResponse({
    status: 200,
    description: 'User deleted successfully.',
    type: User,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin access required.',
  })
  @ApiResponse({ status: 404, description: 'User not found.' })
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
