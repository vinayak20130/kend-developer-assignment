import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getDatabaseConfig } from './config/database.config';
import { TelemetryModule } from './modules/telemetry/telemetry.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { DevicesModule } from './modules/devices/devices.module';
import { SeedModule } from './common/seed/seed.module';
import { CreatePartitionedHistoryTables1000000000001 } from './migrations/1-CreatePartitionedHistoryTables';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...getDatabaseConfig(config),
        migrations: [CreatePartitionedHistoryTables1000000000001],
        migrationsRun: true,
      }),
    }),
    TelemetryModule,
    AnalyticsModule,
    DevicesModule,
    SeedModule,
  ],
})
export class AppModule {}
