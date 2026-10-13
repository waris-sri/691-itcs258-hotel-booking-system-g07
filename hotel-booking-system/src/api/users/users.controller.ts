import {
  Body,
  Controller,
  Delete,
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

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
@UseInterceptors(CacheInterceptor)
@Throttle({ default: { limit: 200, ttl: 10 * 60 * 1000 } })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Public()
  @Post()
  @Redirect('/auth/register', 307)
  register() {
    this.usersService.register();
  }

  @Public()
  @Post('/login')
  @Redirect('/auth/login', 307)
  login() {
    this.usersService.login();
  }

  @Roles(user_type.Admin)
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Roles(user_type.Admin)
  @Get('/admin')
  findAdmin() {
    return this.usersService.findAdmin();
  }

  @Get('/profile')
  findProfile(@Req() req) {
    // console.log(req.user);
    return this.usersService.findProfile(req.user.user_id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Redirect() // Leave empty, the return object overrides it
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    await this.usersService.update(id);

    return {
      url: `/auth/update/${id}`,
      statusCode: 307,
    };
  }

  @Roles(user_type.Admin)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
