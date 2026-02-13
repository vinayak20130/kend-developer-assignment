import { Entity, Column, PrimaryColumn } from 'typeorm';

// This entity is used for TypeORM metadata only.
// The actual table is created via raw SQL migration with partitioning.
// synchronize is disabled for this entity in the module config.
@Entity('vehicle_readings_history', { synchronize: false })
export class VehicleReadingHistory {
  @PrimaryColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'varchar', length: 64 })
  vehicleId: string;

  @Column({ type: 'real' })
  soc: number;

  @Column({ type: 'real' })
  kwhDeliveredDc: number;

  @Column({ type: 'real' })
  batteryTemp: number;

  @PrimaryColumn({ type: 'timestamptz' })
  timestamp: Date;
}
