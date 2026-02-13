import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { DevicesService } from './devices.service';

@Controller('v1/devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post('meters')
  @HttpCode(HttpStatus.CREATED)
  async registerMeter(
    @Body() body: { meterId: string; siteId?: string },
  ) {
    return this.devicesService.registerMeter(body.meterId, body.siteId);
  }

  @Post('vehicles')
  @HttpCode(HttpStatus.CREATED)
  async registerVehicle(
    @Body() body: { vehicleId: string; meterId?: string },
  ) {
    return this.devicesService.registerVehicle(body.vehicleId, body.meterId);
  }
}
