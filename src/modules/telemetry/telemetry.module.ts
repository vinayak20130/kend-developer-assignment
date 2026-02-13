import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TelemetryController } from './telemetry.controller';
import { TelemetryService } from './telemetry.service';
import { MeterReadingLive } from './entities/meter-reading-live.entity';
import { VehicleReadingLive } from './entities/vehicle-reading-live.entity';
import { MeterReadingHistory } from './entities/meter-reading-history.entity';
import { VehicleReadingHistory } from './entities/vehicle-reading-history.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MeterReadingLive,
      VehicleReadingLive,
      MeterReadingHistory,
      VehicleReadingHistory,
    ]),
  ],
  controllers: [TelemetryController],
  providers: [TelemetryService],
})
export class TelemetryModule {}
