import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePartitionedHistoryTables1000000000001
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // ── Meter readings history (partitioned) ──
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS meter_readings_history (
        id       BIGINT GENERATED ALWAYS AS IDENTITY,
        "meterId"        VARCHAR(64) NOT NULL,
        "kwhConsumedAc"  REAL,
        voltage          REAL,
        timestamp        TIMESTAMPTZ NOT NULL,
        PRIMARY KEY (id, timestamp)
      ) PARTITION BY RANGE (timestamp);
    `);

    // ── Vehicle readings history (partitioned) ──
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS vehicle_readings_history (
        id        BIGINT GENERATED ALWAYS AS IDENTITY,
        "vehicleId"      VARCHAR(64) NOT NULL,
        soc              REAL,
        "kwhDeliveredDc" REAL,
        "batteryTemp"    REAL,
        timestamp        TIMESTAMPTZ NOT NULL,
        PRIMARY KEY (id, timestamp)
      ) PARTITION BY RANGE (timestamp);
    `);

    // ── Create 6 monthly partitions + default ──
    const now = new Date();
    const startMonth = now.getMonth(); // 0-based
    const startYear = now.getFullYear();

    for (let i = 0; i < 6; i++) {
      const from = new Date(startYear, startMonth + i, 1);
      const to = new Date(startYear, startMonth + i + 1, 1);
      const label = `${from.getFullYear()}_${String(from.getMonth() + 1).padStart(2, '0')}`;
      const fromStr = from.toISOString().slice(0, 10);
      const toStr = to.toISOString().slice(0, 10);

      await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS meter_readings_history_${label}
          PARTITION OF meter_readings_history
          FOR VALUES FROM ('${fromStr}') TO ('${toStr}');
      `);
      await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS vehicle_readings_history_${label}
          PARTITION OF vehicle_readings_history
          FOR VALUES FROM ('${fromStr}') TO ('${toStr}');
      `);
    }

    // Default catch-all partitions
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS meter_readings_history_default
        PARTITION OF meter_readings_history DEFAULT;
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS vehicle_readings_history_default
        PARTITION OF vehicle_readings_history DEFAULT;
    `);

    // ── Indexes ──
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_meter_history_meter_ts
        ON meter_readings_history ("meterId", timestamp DESC);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_meter_history_ts_brin
        ON meter_readings_history USING BRIN (timestamp);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_vehicle_history_vehicle_ts
        ON vehicle_readings_history ("vehicleId", timestamp DESC);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_vehicle_history_ts_brin
        ON vehicle_readings_history USING BRIN (timestamp);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS meter_readings_history CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS vehicle_readings_history CASCADE`);
  }
}
