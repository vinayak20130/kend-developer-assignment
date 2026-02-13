import { Test, TestingModule } from '@nestjs/testing';
import { TelemetryService } from './telemetry.service';
import { DataSource } from 'typeorm';

describe('TelemetryService', () => {
  let service: TelemetryService;
  let mockManager: { query: jest.Mock };

  beforeEach(async () => {
    mockManager = { query: jest.fn().mockResolvedValue([]) };

    const mockDataSource = {
      transaction: jest.fn((cb: (manager: any) => Promise<any>) =>
        cb(mockManager),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TelemetryService,
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<TelemetryService>(TelemetryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should ingest a single meter reading with dual-write', async () => {
    const result = await service.ingestMeterReadings([
      {
        meterId: 'MTR-001',
        kwhConsumedAc: 1.5,
        voltage: 230,
        timestamp: '2026-02-13T10:00:00Z',
      },
    ]);
    expect(result).toEqual({ ingested: 1 });
    // auto-register + upsert live + insert history = 3 queries
    expect(mockManager.query).toHaveBeenCalledTimes(3);
  });

  it('should ingest multiple meter readings in batch', async () => {
    const readings = [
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
    const result = await service.ingestMeterReadings(readings);
    expect(result).toEqual({ ingested: 2 });
    // 2*(register + upsert) + 1 batch insert = 5
    expect(mockManager.query).toHaveBeenCalledTimes(5);
  });

  it('should ingest a single vehicle reading with dual-write', async () => {
    const result = await service.ingestVehicleReadings([
      {
        vehicleId: 'VH-001',
        soc: 80,
        kwhDeliveredDc: 0.9,
        batteryTemp: 30,
        timestamp: '2026-02-13T10:00:00Z',
      },
    ]);
    expect(result).toEqual({ ingested: 1 });
    expect(mockManager.query).toHaveBeenCalledTimes(3);
  });

  it('should handle empty array gracefully', async () => {
    const result = await service.ingestMeterReadings([]);
    expect(result).toEqual({ ingested: 0 });
    expect(mockManager.query).not.toHaveBeenCalled();
  });
});
