import { PartialType } from '@nestjs/swagger';
import { CreateSystemBehaviorDto } from './create-system-behavior.dto';

export class UpdateSystemBehaviorDto extends PartialType(
  CreateSystemBehaviorDto
) {}
