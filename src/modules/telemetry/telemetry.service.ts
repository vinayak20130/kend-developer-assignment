import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { MeterReadingDto } from './dto/meter-reading.dto';
import { VehicleReadingDto } from './dto/vehicle-reading.dto';

@Injectable()
export class TelemetryService {
  constructor(private readonly dataSource: DataSource) {}

  async ingestMeterReadings(
    readings: MeterReadingDto[],
  ): Promise<{ ingested: number }> {
    return this.dataSource.transaction(async (manager) => {
      for (const reading of readings) {
        // Auto-register meter if not exists
        await manager.query(
          `INSERT INTO meters ("meterId", "createdAt", "updatedAt")
           VALUES ($1, NOW(), NOW())
           ON CONFLICT ("meterId") DO NOTHING`,
          [reading.meterId],
        );

        // Upsert live reading
        await manager.query(
          `INSERT INTO meter_readings_live ("meterId", "kwhConsumedAc", voltage, timestamp)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT ("meterId") DO UPDATE SET
             "kwhConsumedAc" = EXCLUDED."kwhConsumedAc",
             voltage = EXCLUDED.voltage,
             timestamp = EXCLUDED.timestamp`,
          [reading.meterId, reading.kwhConsumedAc, reading.voltage, reading.timestamp],
        );
      }

      // Batch insert into history
      if (readings.length > 0) {
        const params: any[] = [];
        const valueClauses: string[] = [];
        readings.forEach((reading, i) => {
          const offset = i * 4;
          valueClauses.push(
            `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`,
          );
          params.push(reading.meterId, reading.kwhConsumedAc, reading.voltage, reading.timestamp);
        });

        await manager.query(
          `INSERT INTO meter_readings_history ("meterId", "kwhConsumedAc", voltage, timestamp)
           VALUES ${valueClauses.join(', ')}`,
          params,
        );
      }

      return { ingested: readings.length };
    });
  }

  async ingestVehicleReadings(
    readings: VehicleReadingDto[],
  ): Promise<{ ingested: number }> {
    return this.dataSource.transaction(async (manager) => {
      for (const reading of readings) {
        // Auto-register vehicle if not exists
        await manager.query(
          `INSERT INTO vehicles ("vehicleId", "createdAt", "updatedAt")
           VALUES ($1, NOW(), NOW())
           ON CONFLICT ("vehicleId") DO NOTHING`,
          [reading.vehicleId],
        );

        // Upsert live reading
        await manager.query(
          `INSERT INTO vehicle_readings_live ("vehicleId", soc, "kwhDeliveredDc", "batteryTemp", timestamp)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT ("vehicleId") DO UPDATE SET
             soc = EXCLUDED.soc,
             "kwhDeliveredDc" = EXCLUDED."kwhDeliveredDc",
             "batteryTemp" = EXCLUDED."batteryTemp",
             timestamp = EXCLUDED.timestamp`,
          [reading.vehicleId, reading.soc, reading.kwhDeliveredDc, reading.batteryTemp, reading.timestamp],
        );
      }

      // Batch insert into history
      if (readings.length > 0) {
        const params: any[] = [];
        const valueClauses: string[] = [];
        readings.forEach((reading, i) => {
          const offset = i * 5;
          valueClauses.push(
            `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5})`,
          );
          params.push(
            reading.vehicleId,
            reading.soc,
            reading.kwhDeliveredDc,
            reading.batteryTemp,
            reading.timestamp,
          );
        });

        await manager.query(
          `INSERT INTO vehicle_readings_history ("vehicleId", soc, "kwhDeliveredDc", "batteryTemp", timestamp)
           VALUES ${valueClauses.join(', ')}`,
          params,
        );
      }

      return { ingested: readings.length };
    });
  }
}
