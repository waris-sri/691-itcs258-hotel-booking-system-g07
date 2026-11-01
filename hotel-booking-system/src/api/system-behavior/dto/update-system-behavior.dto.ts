import { PartialType } from '@nestjs/mapped-types';
import { CreateSystemBehaviorDto } from './create-system-behavior.dto';

export class UpdateSystemBehaviorDto extends PartialType(CreateSystemBehaviorDto) {}
