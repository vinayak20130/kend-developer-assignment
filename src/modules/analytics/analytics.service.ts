import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface PerformanceResult {
  vehicleId: string;
  meterId: string | null;
  periodStart: string;
  periodEnd: string;
  totalAcConsumedKwh: number;
  totalDcDeliveredKwh: number;
  efficiencyRatio: number;
  avgBatteryTempC: number;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly dataSource: DataSource) {}

  async getPerformance(vehicleId: string): Promise<PerformanceResult> {
    const rows = await this.dataSource.query(
      `
      WITH params AS (
        SELECT
          v."vehicleId",
          v."meterId",
          NOW() - INTERVAL '24 hours' AS t_start,
          NOW() AS t_end
        FROM vehicles v
        WHERE v."vehicleId" = $1
      ),
      meter_agg AS (
        SELECT COALESCE(SUM(m."kwhConsumedAc"), 0) AS total_ac
        FROM meter_readings_history m, params p
        WHERE m."meterId" = p."meterId"
          AND m.timestamp >= p.t_start
          AND m.timestamp < p.t_end
      ),
      vehicle_agg AS (
        SELECT
          COALESCE(SUM(v."kwhDeliveredDc"), 0) AS total_dc,
          COALESCE(AVG(v."batteryTemp"), 0) AS avg_temp
        FROM vehicle_readings_history v, params p
        WHERE v."vehicleId" = p."vehicleId"
          AND v.timestamp >= p.t_start
          AND v.timestamp < p.t_end
      )
      SELECT
        p."vehicleId",
        p."meterId",
        p.t_start AS "periodStart",
        p.t_end AS "periodEnd",
        m.total_ac,
        va.total_dc,
        CASE WHEN m.total_ac > 0
          THEN ROUND((va.total_dc / m.total_ac)::numeric, 4)
          ELSE 0
        END AS efficiency,
        ROUND(va.avg_temp::numeric, 2) AS avg_temp
      FROM params p, meter_agg m, vehicle_agg va
      `,
      [vehicleId],
    );

    if (!rows || rows.length === 0) {
      throw new NotFoundException(
        `Vehicle "${vehicleId}" not found in registry`,
      );
    }

    const row = rows[0];
    return {
      vehicleId: row.vehicleId,
      meterId: row.meterId,
      periodStart: row.periodStart,
      periodEnd: row.periodEnd,
      totalAcConsumedKwh: parseFloat(row.total_ac) || 0,
      totalDcDeliveredKwh: parseFloat(row.total_dc) || 0,
      efficiencyRatio: parseFloat(row.efficiency) || 0,
      avgBatteryTempC: parseFloat(row.avg_temp) || 0,
    };
  }
}
