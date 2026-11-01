import { PartialType } from '@nestjs/mapped-types';
import { CreateSearchAndFilterDto } from './create-search-and-filter.dto';

export class UpdateSearchAndFilterDto extends PartialType(CreateSearchAndFilterDto) {}
