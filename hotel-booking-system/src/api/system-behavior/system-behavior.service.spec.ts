import { Test, TestingModule } from '@nestjs/testing';
import { SystemBehaviorService } from './system-behavior.service';

describe('SystemBehaviorService', () => {
  let service: SystemBehaviorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SystemBehaviorService],
    }).compile();

    service = module.get<SystemBehaviorService>(SystemBehaviorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
