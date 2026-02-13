import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit(): Promise<void> {
    const meterCount = await this.dataSource.query(
      `SELECT COUNT(*) as cnt FROM meters`,
    );
    if (parseInt(meterCount[0].cnt, 10) > 0) {
      this.logger.log('Database already seeded — skipping');
      return;
    }

    this.logger.log('Seeding sample data...');
    await this.seed();
    this.logger.log('Seeding complete');
  }

  private async seed(): Promise<void> {
    const meters = ['MTR-001', 'MTR-002', 'MTR-003'];
    const vehicles = [
      { vehicleId: 'VH-001', meterId: 'MTR-001' },
      { vehicleId: 'VH-002', meterId: 'MTR-002' },
      { vehicleId: 'VH-003', meterId: 'MTR-003' },
    ];

    // Register meters
    for (const meterId of meters) {
      await this.dataSource.query(
        `INSERT INTO meters ("meterId", "siteId", "createdAt", "updatedAt")
         VALUES ($1, 'SITE-A', NOW(), NOW())
         ON CONFLICT ("meterId") DO NOTHING`,
        [meterId],
      );
    }

    // Register vehicles linked to meters
    for (const v of vehicles) {
      await this.dataSource.query(
        `INSERT INTO vehicles ("vehicleId", "meterId", "createdAt", "updatedAt")
         VALUES ($1, $2, NOW(), NOW())
         ON CONFLICT ("vehicleId") DO NOTHING`,
        [v.vehicleId, v.meterId],
      );
    }

    // Generate 24 hours of readings (one per minute = 1440 rows each)
    const now = new Date();
    for (let minAgo = 1440; minAgo >= 0; minAgo -= 10) {
      const ts = new Date(now.getTime() - minAgo * 60_000).toISOString();

      for (const meterId of meters) {
        const kwh = 0.5 + Math.random() * 1.5;
        const voltage = 220 + Math.random() * 20;

        await this.dataSource.query(
          `INSERT INTO meter_readings_history ("meterId", "kwhConsumedAc", voltage, timestamp)
           VALUES ($1, $2, $3, $4)`,
          [meterId, kwh, voltage, ts],
        );
      }

      for (const v of vehicles) {
        const soc = 20 + Math.random() * 60;
        const kwhDc = 0.4 + Math.random() * 1.2;
        const temp = 25 + Math.random() * 15;

        await this.dataSource.query(
          `INSERT INTO vehicle_readings_history ("vehicleId", soc, "kwhDeliveredDc", "batteryTemp", timestamp)
           VALUES ($1, $2, $3, $4, $5)`,
          [v.vehicleId, soc, kwhDc, temp, ts],
        );
      }
    }

    // Update live tables with latest values
    for (const meterId of meters) {
      await this.dataSource.query(
        `INSERT INTO meter_readings_live ("meterId", "kwhConsumedAc", voltage, timestamp)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT ("meterId") DO UPDATE SET
           "kwhConsumedAc" = EXCLUDED."kwhConsumedAc",
           voltage = EXCLUDED.voltage,
           timestamp = EXCLUDED.timestamp`,
        [meterId, 1.0, 230],
      );
    }

    for (const v of vehicles) {
      await this.dataSource.query(
        `INSERT INTO vehicle_readings_live ("vehicleId", soc, "kwhDeliveredDc", "batteryTemp", timestamp)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT ("vehicleId") DO UPDATE SET
           soc = EXCLUDED.soc,
           "kwhDeliveredDc" = EXCLUDED."kwhDeliveredDc",
           "batteryTemp" = EXCLUDED."batteryTemp",
           timestamp = EXCLUDED.timestamp`,
        [v.vehicleId, 50, 0.8, 30],
      );
    }
  }
}
