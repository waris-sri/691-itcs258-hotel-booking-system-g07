import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { Room } from './entities/room.entity';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/guards/roles.decorator';
import { user_type } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { UseGuards, UseInterceptors } from '@nestjs/common';

@ApiTags('Rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rooms')
@UseInterceptors(CacheInterceptor)
@Throttle({ default: { limit: 200, ttl: 10 * 60 * 1000 } })
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Roles(user_type.Admin)
  @Post()
  create(@Body() createRoomDto: CreateRoomDto) {
    return this.RoomsService.create(createRoomDto);
    return this.roomsService.create(createRoomDto);
  }

  @Get()
  findAll() {
    return this.RoomsService.findAll();
    return this.roomsService.findAll();
  }

  @Roles(user_type.Regular)
  @Get()
  findActive() {
    return this.roomsService.findActive();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get room by ID' })
  @ApiParam({ name: 'id', description: 'Room unique identifier', example: 'R001' })
  @ApiResponse({ status: 200, description: 'Room found successfully.', type: Room })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  findOne(@Param('id') id: string) {
    return this.roomsService.findOne(id);
  }

  @Roles(user_type.Admin)
  @Patch(':id')
  @ApiOperation({ summary: 'Update room by ID' })
  @ApiParam({ name: 'id', description: 'Room unique identifier', example: 'R001' })
  @ApiResponse({ status: 200, description: 'Room updated successfully.', type: Room })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  update(@Param('id') id: string, @Body() updateRoomDto: UpdateRoomDto) {
    return this.roomsService.update(id, updateRoomDto);
  }

  @Roles(user_type.Admin)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.RoomsService.remove(id);
    return this.roomsService.remove(id);
  }

  @Roles(user_type.Admin)
  @Patch('deactivate/:id')
  deactivate(@Param('id') id: string) {
    return this.roomsService.deactivate(id);
  }

  @Roles(user_type.Admin)
  @Patch('activate/:id')
  activate(@Param('id') id: string) {
    return this.roomsService.activate(id);
  }
}
