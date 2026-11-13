import { Test, TestingModule } from '@nestjs/testing';
import { SearchAndFiltersService } from './search-and-filters.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('SearchAndFiltersService', () => {
  let service: SearchAndFiltersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SearchAndFiltersService, PrismaService],
    }).compile();

    service = module.get<SearchAndFiltersService>(SearchAndFiltersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
