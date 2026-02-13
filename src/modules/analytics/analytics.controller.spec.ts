import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { NotFoundException } from '@nestjs/common';

describe('AnalyticsController', () => {
  let controller: AnalyticsController;
  let service: AnalyticsService;

  const mockResult = {
    vehicleId: 'VH-001',
    meterId: 'MTR-001',
    periodStart: '2026-02-12T10:00:00Z',
    periodEnd: '2026-02-13T10:00:00Z',
    totalAcConsumedKwh: 120.5,
    totalDcDeliveredKwh: 105.2,
    efficiencyRatio: 0.873,
    avgBatteryTempC: 32.15,
  };

  beforeEach(async () => {
    const mockService = {
      getPerformance: jest.fn().mockResolvedValue(mockResult),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [{ provide: AnalyticsService, useValue: mockService }],
    }).compile();

    controller = module.get<AnalyticsController>(AnalyticsController);
    service = module.get<AnalyticsService>(AnalyticsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return performance data for a valid vehicleId', async () => {
    const result = await controller.getPerformance('VH-001');
    expect(result).toEqual(mockResult);
    expect(service.getPerformance).toHaveBeenCalledWith('VH-001');
  });

  it('should propagate NotFoundException for unknown vehicle', async () => {
    jest
      .spyOn(service, 'getPerformance')
      .mockRejectedValue(new NotFoundException('Vehicle "VH-999" not found'));
    await expect(controller.getPerformance('VH-999')).rejects.toThrow(
      NotFoundException,
    );
  });
});
