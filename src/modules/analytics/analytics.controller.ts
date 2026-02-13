import { Controller, Get, Param } from '@nestjs/common';
import { AnalyticsService, PerformanceResult } from './analytics.service';

@Controller('v1/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('performance/:vehicleId')
  async getPerformance(
    @Param('vehicleId') vehicleId: string,
  ): Promise<PerformanceResult> {
    return this.analyticsService.getPerformance(vehicleId);
  }
}
