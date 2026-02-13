import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Meter } from './entities/meter.entity';
import { Vehicle } from './entities/vehicle.entity';

@Injectable()
export class DevicesService {
  constructor(
    @InjectRepository(Meter)
    private readonly meterRepo: Repository<Meter>,
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,
  ) {}

  async registerMeter(meterId: string, siteId?: string): Promise<Meter> {
    const existing = await this.meterRepo.findOne({ where: { meterId } });
    if (existing) {
      throw new ConflictException(`Meter "${meterId}" already registered`);
    }
    const meter = this.meterRepo.create({ meterId, siteId: siteId ?? null });
    return this.meterRepo.save(meter);
  }

  async registerVehicle(
    vehicleId: string,
    meterId?: string,
  ): Promise<Vehicle> {
    const existing = await this.vehicleRepo.findOne({ where: { vehicleId } });
    if (existing) {
      throw new ConflictException(`Vehicle "${vehicleId}" already registered`);
    }
    const vehicle = this.vehicleRepo.create({
      vehicleId,
      meterId: meterId ?? null,
    });
    return this.vehicleRepo.save(vehicle);
  }
}
