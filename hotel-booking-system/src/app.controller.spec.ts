import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;
  let appService: AppService;

  const mockAppService = {
    getHello: jest.fn(),
    health: jest.fn(),
  };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: AppService,
          useValue: mockAppService,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
    appService = app.get<AppService>(AppService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(appController).toBeDefined();
  });

  describe('getHello', () => {
    it('should return "Hello World!"', () => {
      mockAppService.getHello.mockReturnValue('Hello World!');
      expect(appController.getHello()).toBe('Hello World!');
      expect(mockAppService.getHello).toHaveBeenCalled();
    });
  });

  describe('health', () => {
    it('should return health status', async () => {
      const mockHealth = { status: 'ok', database: 'connected', framework: 'nestjs' };
      mockAppService.health.mockResolvedValue(mockHealth);

      const result = await appController.health();
      expect(result).toEqual(mockHealth);
      expect(mockAppService.health).toHaveBeenCalled();
    });

    it('should throw an error if service health check fails', async () => {
      mockAppService.health.mockRejectedValue(new Error('DB unavailable'));
      await expect(appController.health()).rejects.toThrow('DB unavailable');
      expect(mockAppService.health).toHaveBeenCalled();
    });
  });
});
