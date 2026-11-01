import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { SystemBehaviorService } from './system-behavior.service';
import { CreateSystemBehaviorDto } from './dto/create-system-behavior.dto';
import { UpdateSystemBehaviorDto } from './dto/update-system-behavior.dto';

@Controller('system-behavior')
export class SystemBehaviorController {
  constructor(private readonly systemBehaviorService: SystemBehaviorService) {}

  @Post()
  create(@Body() createSystemBehaviorDto: CreateSystemBehaviorDto) {
    return this.systemBehaviorService.create(createSystemBehaviorDto);
  }

  @Get()
  findAll() {
    return this.systemBehaviorService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.systemBehaviorService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateSystemBehaviorDto: UpdateSystemBehaviorDto) {
    return this.systemBehaviorService.update(+id, updateSystemBehaviorDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.systemBehaviorService.remove(+id);
  }
}
