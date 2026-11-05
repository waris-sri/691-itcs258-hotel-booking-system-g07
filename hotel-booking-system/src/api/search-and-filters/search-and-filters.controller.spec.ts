import { Test, TestingModule } from '@nestjs/testing';
import { SearchAndFiltersController } from './search-and-filters.controller';
import { SearchAndFiltersService } from './search-and-filters.service';

describe('SearchAndFiltersController', () => {
  let controller: SearchAndFiltersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SearchAndFiltersController],
      providers: [SearchAndFiltersService],
    }).compile();

    controller = module.get<SearchAndFiltersController>(SearchAndFiltersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
