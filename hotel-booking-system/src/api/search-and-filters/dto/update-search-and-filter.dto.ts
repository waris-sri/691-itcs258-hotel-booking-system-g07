import { PartialType } from '@nestjs/swagger';
import { CreateSearchAndFilterDto } from './create-search-and-filter.dto';

export class UpdateSearchAndFilterDto extends PartialType(
  CreateSearchAndFilterDto
) {}
