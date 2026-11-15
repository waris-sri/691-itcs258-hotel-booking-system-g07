import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { SearchAndFiltersService } from './search-and-filters.service';
import { SearchRoomsQueryDto } from './dto/search-rooms-query.dto';

@ApiTags('Search and Filters')
@ApiBearerAuth()
@Controller('search-and-filters')
export class SearchAndFiltersController {
  constructor(
    private readonly searchAndFiltersService: SearchAndFiltersService
  ) {}

  @Get('rooms')
  @ApiOperation({
    summary:
      'Search for available rooms based on date range, capacity, and room name',
  })
  @ApiResponse({
    status: 200,
    description: 'List of available rooms matching search criteria.',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid date range or capacity parameters.',
  })
  searchAvailableRooms(@Query() queryDto: SearchRoomsQueryDto) {
    return this.searchAndFiltersService.searchAvailableRooms(queryDto);
  }
}
