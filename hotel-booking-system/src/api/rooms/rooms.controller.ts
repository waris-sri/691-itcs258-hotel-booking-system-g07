import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { Room } from './entities/room.entity';

@ApiTags('Rooms')
@ApiBearerAuth()
@Controller('rooms')
export class RoomsController {
  constructor(private readonly RoomsService: RoomsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new room' })
  @ApiResponse({ status: 201, description: 'Room created successfully.', type: Room })
  @ApiResponse({ status: 400, description: 'Bad Request - Room cannot be created.' })
  create(@Body() createRoomDto: CreateRoomDto) {
    return this.RoomsService.create(createRoomDto);
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve all rooms' })
  @ApiResponse({ status: 200, description: 'List of all rooms.', type: [Room] })
  findAll() {
    return this.RoomsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get room by ID' })
  @ApiParam({ name: 'id', description: 'Room unique identifier', example: 'R001' })
  @ApiResponse({ status: 200, description: 'Room found successfully.', type: Room })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  findOne(@Param('id') id: string) {
    return this.RoomsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update room by ID' })
  @ApiParam({ name: 'id', description: 'Room unique identifier', example: 'R001' })
  @ApiResponse({ status: 200, description: 'Room updated successfully.', type: Room })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  update(@Param('id') id: string, @Body() updateRoomDto: UpdateRoomDto) {
    return this.RoomsService.update(id, updateRoomDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete room by ID' })
  @ApiParam({ name: 'id', description: 'Room unique identifier', example: 'R001' })
  @ApiResponse({ status: 200, description: 'Room deleted successfully.', type: Room })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  remove(@Param('id') id: string) {
    return this.RoomsService.remove(id);
  }
}
