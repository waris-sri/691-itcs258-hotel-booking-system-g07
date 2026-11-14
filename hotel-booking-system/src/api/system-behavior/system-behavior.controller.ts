import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { SystemBehaviorService } from './system-behavior.service';
import { CreateSystemBehaviorDto } from './dto/create-system-behavior.dto';
import { UpdateSystemBehaviorDto } from './dto/update-system-behavior.dto';
import { SystemBehavior } from './entities/system-behavior.entity';

@ApiTags('System Behavior')
@ApiBearerAuth()
@Controller('system-behavior')
export class SystemBehaviorController {
  constructor(private readonly systemBehaviorService: SystemBehaviorService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new system behavior configuration' })
  @ApiResponse({
    status: 201,
    description: 'System behavior configuration created successfully.',
    type: SystemBehavior,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid payload format.',
  })
  create(@Body() createSystemBehaviorDto: CreateSystemBehaviorDto) {
    return this.systemBehaviorService.create(createSystemBehaviorDto);
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve all system behavior configurations' })
  @ApiResponse({
    status: 200,
    description: 'List of all system behavior configurations.',
    type: [SystemBehavior],
  })
  findAll() {
    return this.systemBehaviorService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get system behavior configuration by ID' })
  @ApiParam({ name: 'id', description: 'System behavior ID', example: 1 })
  @ApiResponse({
    status: 200,
    description: 'System behavior configuration found.',
    type: SystemBehavior,
  })
  @ApiResponse({
    status: 404,
    description: 'System behavior record not found.',
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.systemBehaviorService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update system behavior configuration by ID' })
  @ApiParam({ name: 'id', description: 'System behavior ID', example: 1 })
  @ApiResponse({
    status: 200,
    description: 'System behavior updated successfully.',
    type: SystemBehavior,
  })
  @ApiResponse({
    status: 404,
    description: 'System behavior record not found.',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateSystemBehaviorDto: UpdateSystemBehaviorDto
  ) {
    return this.systemBehaviorService.update(id, updateSystemBehaviorDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete system behavior configuration by ID' })
  @ApiParam({ name: 'id', description: 'System behavior ID', example: 1 })
  @ApiResponse({
    status: 200,
    description: 'System behavior deleted successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'System behavior record not found.',
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.systemBehaviorService.remove(id);
  }
}
