import { Test, TestingModule } from '@nestjs/testing';
import { DevicesController } from './devices.controller';
import { DevicesService } from './devices.service';

describe('DevicesController', () => {
  let controller: DevicesController;
  let service: DevicesService;

  beforeEach(async () => {
    const mockService = {
      registerMeter: jest.fn().mockResolvedValue({
        id: 'uuid-1',
        meterId: 'MTR-001',
        siteId: 'SITE-A',
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      registerVehicle: jest.fn().mockResolvedValue({
        id: 'uuid-2',
        vehicleId: 'VH-001',
        meterId: 'MTR-001',
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DevicesController],
      providers: [{ provide: DevicesService, useValue: mockService }],
    }).compile();

    controller = module.get<DevicesController>(DevicesController);
    service = module.get<DevicesService>(DevicesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should register a meter', async () => {
    const result = await controller.registerMeter({
      meterId: 'MTR-001',
      siteId: 'SITE-A',
    });
    expect(result.meterId).toBe('MTR-001');
    expect(service.registerMeter).toHaveBeenCalledWith('MTR-001', 'SITE-A');
  });

  it('should register a vehicle', async () => {
    const result = await controller.registerVehicle({
      vehicleId: 'VH-001',
      meterId: 'MTR-001',
    });
    expect(result.vehicleId).toBe('VH-001');
    expect(service.registerVehicle).toHaveBeenCalledWith('VH-001', 'MTR-001');
  });
});
