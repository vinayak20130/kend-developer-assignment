import { Test, TestingModule } from '@nestjs/testing';
import { TelemetryController } from './telemetry.controller';
import { TelemetryService } from './telemetry.service';

describe('TelemetryController', () => {
  let controller: TelemetryController;
  let service: TelemetryService;

  beforeEach(async () => {
    const mockService = {
      ingestMeterReadings: jest.fn().mockResolvedValue({ ingested: 1 }),
      ingestVehicleReadings: jest.fn().mockResolvedValue({ ingested: 1 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TelemetryController],
      providers: [{ provide: TelemetryService, useValue: mockService }],
    }).compile();

    controller = module.get<TelemetryController>(TelemetryController);
    service = module.get<TelemetryService>(TelemetryService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('ingestMeter', () => {
    it('should accept meter readings (pipe pre-normalizes to array)', async () => {
      const readings = [
        {
          meterId: 'MTR-001',
          kwhConsumedAc: 1.5,
          voltage: 230,
          timestamp: '2026-02-13T10:00:00Z',
        },
      ];
      const result = await controller.ingestMeter(readings);
      expect(result).toEqual({ ingested: 1 });
      expect(service.ingestMeterReadings).toHaveBeenCalledWith(readings);
    });

    it('should accept a batch of meter readings', async () => {
      jest
        .spyOn(service, 'ingestMeterReadings')
        .mockResolvedValue({ ingested: 2 });
      const batch = [
        {
          meterId: 'MTR-001',
          kwhConsumedAc: 1.5,
          voltage: 230,
          timestamp: '2026-02-13T10:00:00Z',
        },
        {
          meterId: 'MTR-002',
          kwhConsumedAc: 2.0,
          voltage: 225,
          timestamp: '2026-02-13T10:01:00Z',
        },
      ];
      const result = await controller.ingestMeter(batch);
      expect(result).toEqual({ ingested: 2 });
      expect(service.ingestMeterReadings).toHaveBeenCalledWith(batch);
    });
  });

  describe('ingestVehicle', () => {
    it('should accept vehicle readings (pipe pre-normalizes to array)', async () => {
      const readings = [
        {
          vehicleId: 'VH-001',
          soc: 80,
          kwhDeliveredDc: 0.9,
          batteryTemp: 30,
          timestamp: '2026-02-13T10:00:00Z',
        },
      ];
      const result = await controller.ingestVehicle(readings);
      expect(result).toEqual({ ingested: 1 });
      expect(service.ingestVehicleReadings).toHaveBeenCalledWith(readings);
    });

    it('should accept a batch of vehicle readings', async () => {
      jest
        .spyOn(service, 'ingestVehicleReadings')
        .mockResolvedValue({ ingested: 2 });
      const batch = [
        {
          vehicleId: 'VH-001',
          soc: 80,
          kwhDeliveredDc: 0.9,
          batteryTemp: 30,
          timestamp: '2026-02-13T10:00:00Z',
        },
        {
          vehicleId: 'VH-002',
          soc: 60,
          kwhDeliveredDc: 1.1,
          batteryTemp: 28,
          timestamp: '2026-02-13T10:01:00Z',
        },
      ];
      const result = await controller.ingestVehicle(batch);
      expect(result).toEqual({ ingested: 2 });
      expect(service.ingestVehicleReadings).toHaveBeenCalledWith(batch);
    });
  });
});
