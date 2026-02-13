import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('vehicle_readings_live')
export class VehicleReadingLive {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  vehicleId: string;

  @Column({ type: 'real' })
  soc: number;

  @Column({ type: 'real' })
  kwhDeliveredDc: number;

  @Column({ type: 'real' })
  batteryTemp: number;

  @Column({ type: 'timestamptz' })
  timestamp: Date;
}
