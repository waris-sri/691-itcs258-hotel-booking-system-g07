import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { RoomService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateUserDto } from '../users/dto/update-user.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/guards/roles.decorator';
import { user_type } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { CacheInterceptor } from '@nestjs/cache-manager';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('room')
@UseInterceptors(CacheInterceptor)
@Throttle({ default: { limit: 200, ttl: 10 * 60 * 1000 } })
export class RoomController {
  constructor(private readonly roomService: RoomService) { }

  @Roles(user_type.Admin)
  @Post()
  create(@Body() createRoomDto: CreateRoomDto) {
    return this.roomService.create(createRoomDto);
  }

  @Get()
  findAll() {
    return this.roomService.findAll();
  }

  @Roles(user_type.Regular)
  @Get()
  findActive() {
    return this.roomService.findActive();
  }

  @Get(':id')
  findOne(@Param('id') user_id: string) {
    return this.roomService.findOne(user_id);
  }

  @Roles(user_type.Admin)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.roomService.update(id, updateUserDto);
  }

  @Roles(user_type.Admin)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.roomService.remove(id);
  }

  @Roles(user_type.Admin)
  @Patch('deactivate/:id')
  deactivate(@Param('id') id: string) {
    return this.roomService.deactivate(id);
  }

  @Roles(user_type.Admin)
  @Patch('activate/:id')
  activate(@Param('id') id: string) {
    return this.roomService.activate(id);
  }
}
