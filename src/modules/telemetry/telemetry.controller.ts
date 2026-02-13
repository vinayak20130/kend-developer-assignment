import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { MeterReadingDto } from './dto/meter-reading.dto';
import { VehicleReadingDto } from './dto/vehicle-reading.dto';
import { ParseTelemetryArrayPipe } from '../../common/pipes/parse-telemetry-array.pipe';

@Controller('v1/telemetry')
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Post('meter')
  @HttpCode(HttpStatus.CREATED)
  async ingestMeter(
    @Body(new ParseTelemetryArrayPipe(MeterReadingDto))
    readings: MeterReadingDto[],
  ): Promise<{ ingested: number }> {
    return this.telemetryService.ingestMeterReadings(readings);
  }

  @Post('vehicle')
  @HttpCode(HttpStatus.CREATED)
  async ingestVehicle(
    @Body(new ParseTelemetryArrayPipe(VehicleReadingDto))
    readings: VehicleReadingDto[],
  ): Promise<{ ingested: number }> {
    return this.telemetryService.ingestVehicleReadings(readings);
  }
}
