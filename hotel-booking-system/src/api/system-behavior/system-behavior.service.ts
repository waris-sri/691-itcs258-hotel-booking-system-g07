import { Injectable } from '@nestjs/common';
import { CreateSystemBehaviorDto } from './dto/create-system-behavior.dto';
import { UpdateSystemBehaviorDto } from './dto/update-system-behavior.dto';

@Injectable()
export class SystemBehaviorService {
  create(createSystemBehaviorDto: CreateSystemBehaviorDto) {
    return 'This action adds a new systemBehavior';
  }

  findAll() {
    return `This action returns all systemBehavior`;
  }

  findOne(id: number) {
    return `This action returns a #${id} systemBehavior`;
  }

  update(id: number, updateSystemBehaviorDto: UpdateSystemBehaviorDto) {
    return `This action updates a #${id} systemBehavior`;
  }

  remove(id: number) {
    return `This action removes a #${id} systemBehavior`;
  }
}
