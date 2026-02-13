import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service';
import { DataSource } from 'typeorm';
import { NotFoundException } from '@nestjs/common';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let mockDataSource: { query: jest.Mock };

  beforeEach(async () => {
    mockDataSource = { query: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return performance data for valid vehicle', async () => {
    mockDataSource.query.mockResolvedValue([
      {
        vehicleId: 'VH-001',
        meterId: 'MTR-001',
        periodStart: '2026-02-12T10:00:00Z',
        periodEnd: '2026-02-13T10:00:00Z',
        total_ac: '120.5',
        total_dc: '105.2',
        efficiency: '0.8730',
        avg_temp: '32.15',
      },
    ]);

    const result = await service.getPerformance('VH-001');
    expect(result.vehicleId).toBe('VH-001');
    expect(result.efficiencyRatio).toBe(0.873);
    expect(result.totalAcConsumedKwh).toBe(120.5);
    expect(result.totalDcDeliveredKwh).toBe(105.2);
    expect(result.avgBatteryTempC).toBe(32.15);
  });

  it('should throw NotFoundException for unknown vehicle', async () => {
    mockDataSource.query.mockResolvedValue([]);
    await expect(service.getPerformance('VH-999')).rejects.toThrow(
      NotFoundException,
    );
  });
});
