import { Entity, Column, PrimaryColumn } from 'typeorm';

// This entity is used for TypeORM metadata only.
// The actual table is created via raw SQL migration with partitioning.
// synchronize is disabled for this entity in the module config.
@Entity('meter_readings_history', { synchronize: false })
export class MeterReadingHistory {
  @PrimaryColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'varchar', length: 64 })
  meterId: string;

  @Column({ type: 'real' })
  kwhConsumedAc: number;

  @Column({ type: 'real' })
  voltage: number;

  @PrimaryColumn({ type: 'timestamptz' })
  timestamp: Date;
}
