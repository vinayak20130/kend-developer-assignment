import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('meter_readings_live')
export class MeterReadingLive {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  meterId: string;

  @Column({ type: 'real' })
  kwhConsumedAc: number;

  @Column({ type: 'real' })
  voltage: number;

  @Column({ type: 'timestamptz' })
  timestamp: Date;
}
