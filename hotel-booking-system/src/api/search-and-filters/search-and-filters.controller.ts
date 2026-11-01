import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { ResponseMessage } from '../system-behavior/system-behavior.module';
import { SearchRoomsQueryDto } from './dto/search-rooms-query.dto';
import { SearchAndFiltersService } from './search-and-filters.service';

@UseGuards(JwtAuthGuard)
@Controller('search-and-filters')
export class SearchAndFiltersController {
  constructor(private readonly searchService: SearchAndFiltersService) {}

  // GET /search-and-filters/rooms?check_in_datetime=2026-11-05&check_out_datetime=2026-11-07&min_capacity=2
  @Get('rooms')
  @ResponseMessage('Available rooms retrieved successfully.')
  searchRooms(@Query() query: SearchRoomsQueryDto) {
    return this.searchService.searchAvailableRooms(query);
  }
}