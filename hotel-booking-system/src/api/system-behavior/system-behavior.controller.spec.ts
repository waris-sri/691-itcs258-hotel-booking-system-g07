import { Test, TestingModule } from '@nestjs/testing';
import { SystemBehaviorController } from './system-behavior.controller';
import { SystemBehaviorService } from './system-behavior.service';

describe('SystemBehaviorController', () => {
  let controller: SystemBehaviorController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SystemBehaviorController],
      providers: [SystemBehaviorService],
    }).compile();

    controller = module.get<SystemBehaviorController>(SystemBehaviorController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
