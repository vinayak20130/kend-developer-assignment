# High-Scale Energy Ingestion Engine

NestJS + PostgreSQL backend that ingests telemetry from 10,000+ Smart Meters and EVs (14.4M records/day), stores data in hot/cold layers, and exposes a 24-hour power efficiency analytics endpoint.

## Quick Start

```bash
# 1. Start PostgreSQL with Docker
docker-compose up db -d

# 2. Install dependencies
npm install

# 3. Run the app (migrations run automatically)
npm run start:dev

# Or run everything with Docker
docker-compose up --build
```

The API is available at `http://localhost:3000`. On first startup, sample data is seeded automatically.

## Data Correlation & Power Loss Thesis

The system correlates two independent hardware streams to detect energy inefficiency:

```
Grid (AC)                              Vehicle (DC)
┌──────────────┐                       ┌──────────────┐
│  Smart Meter │── kwhConsumedAc ──┐   │   EV / EVSE  │── kwhDeliveredDc ──┐
│  (Grid Side) │── voltage         │   │ (Vehicle Side)│── soc              │
└──────────────┘                   │   └──────────────┘── batteryTemp       │
                                   ▼                                        ▼
                              ┌────────────────────────────────────────────────┐
                              │  Analytics CTE: efficiency = DC / AC          │
                              │  Healthy: ≥ 85%    Faulty: < 85%             │
                              └────────────────────────────────────────────────┘
```

**How it works:**
- Each `Vehicle` record has a `meterId` foreign key linking it to the `Meter` that supplies its power.
- The analytics query joins `vehicle_readings_history` with `meter_readings_history` via this `meterId` to sum AC consumed vs. DC delivered over 24 hours.
- The **efficiency ratio** (`totalDcDeliveredKwh / totalAcConsumedKwh`) reveals conversion losses. In a healthy system, AC-to-DC conversion wastes ~10-15% as heat. A ratio below 0.85 signals a hardware fault, cable degradation, or energy leakage worth investigating.

## Architecture

### Hot/Cold Storage Design

| Layer | Tables | Purpose |
|-------|--------|---------|
| **Registry** | `meters`, `vehicles` | Device registration with FK linking vehicles to meters |
| **Hot (Live)** | `meter_readings_live`, `vehicle_readings_live` | One row per device, upserted on every reading |
| **Cold (History)** | `meter_readings_history`, `vehicle_readings_history` | Append-only, partitioned by month |

### Partitioning Strategy

History tables use **monthly RANGE partitions** on `timestamp`. At 14.4M rows/day (~432M/month), monthly partitions keep individual partition sizes manageable. A 24-hour analytics query touches at most 2 partitions (month boundary), and PostgreSQL's partition pruning eliminates the rest.

### Indexes

| Table | Index | Type | Purpose |
|-------|-------|------|---------|
| `meter_readings_history` | `(meterId, timestamp DESC)` | B-tree | Analytics range scan |
| `meter_readings_history` | `(timestamp)` | BRIN | Time-only scans |
| `vehicle_readings_history` | `(vehicleId, timestamp DESC)` | B-tree | Analytics range scan |
| `vehicle_readings_history` | `(timestamp)` | BRIN | Time-only scans |

### Ingestion Pipeline (Dual-Write)

```
HTTP Request → ValidationPipe (DTO) → TelemetryService
  ├── UPSERT → live table (ON CONFLICT DO UPDATE)
  └── INSERT → history table (append-only into current partition)
```

Both writes happen in a single transaction. Devices are auto-registered on first telemetry.

## API Reference

### Telemetry Ingestion

**POST /v1/telemetry/meter** — Single or batch meter readings

```json
{ "meterId": "MTR-001", "kwhConsumedAc": 1.5, "voltage": 230, "timestamp": "2026-02-13T10:00:00Z" }
```

**POST /v1/telemetry/vehicle** — Single or batch vehicle readings

```json
{ "vehicleId": "VH-001", "soc": 80, "kwhDeliveredDc": 0.9, "batteryTemp": 30, "timestamp": "2026-02-13T10:00:00Z" }
```

Both endpoints accept either a single object or an array. Returns `201 Created` with `{ "ingested": N }`.

### Analytics

**GET /v1/analytics/performance/:vehicleId** — 24-hour power efficiency

```json
{
  "vehicleId": "VH-001",
  "meterId": "MTR-001",
  "periodStart": "2026-02-12T10:00:00Z",
  "periodEnd": "2026-02-13T10:00:00Z",
  "totalAcConsumedKwh": 120.5,
  "totalDcDeliveredKwh": 105.2,
  "efficiencyRatio": 0.8730,
  "avgBatteryTempC": 32.15
}
```

The analytics query uses a CTE with partition pruning and B-tree index range scans — no full table scans.

### Device Registration

**POST /v1/devices/meters** — `{ "meterId": "MTR-001", "siteId": "SITE-A" }`

**POST /v1/devices/vehicles** — `{ "vehicleId": "VH-001", "meterId": "MTR-001" }`

## Project Structure

```
src/
├── app.module.ts                           # Root module wiring
├── main.ts                                 # Bootstrap with ValidationPipe
├── config/database.config.ts               # TypeORM config from env
├── migrations/                             # Raw SQL for partitioned tables
├── modules/
│   ├── telemetry/                          # Ingestion endpoints + dual-write
│   ├── analytics/                          # 24-hour performance query
│   └── devices/                            # Device registration CRUD
└── common/seed/                            # Dev data seeding
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USER` | `fleet` | Database user |
| `DB_PASS` | `fleet` | Database password |
| `DB_NAME` | `fleet` | Database name |

## Testing

```bash
npm test          # Unit tests
npm run test:e2e  # E2E tests (requires running DB)
```

## Design Decisions

1. **Raw SQL for history inserts** — TypeORM's query builder doesn't natively handle `PARTITION BY RANGE` or parameterized batch inserts efficiently. Raw SQL gives full control over partition-aware writes and `ON CONFLICT` upserts.

2. **`synchronize: false` for history entities** — Partitioned tables are created via migration (raw DDL). TypeORM's `synchronize` doesn't support partitioning, so these entities exist solely for TypeORM metadata.

3. **Auto-registration on ingest** — To support 10K+ devices streaming telemetry, we auto-create device entries on first reading rather than requiring pre-registration. This eliminates a setup step and prevents ingestion failures.

4. **BRIN indexes on timestamp** — At high data volumes, BRIN indexes are orders of magnitude smaller than B-tree for time-based columns, while still enabling efficient time-range scans.

5. **Custom array validation pipe** — NestJS's `ValidationPipe` cannot validate individual items inside a JSON array body. A custom `ParseTelemetryArrayPipe` normalizes single-object and array payloads, then validates each item against the DTO class using `class-validator`, returning per-item error details on failure.

## Handling 14.4 Million Records/Day

**Scale math:** 10,000 devices x 2 streams x 1,440 min/day = **28.8M readings/day** (14.4M per table).

| Challenge | Solution |
|-----------|----------|
| Write throughput | Batch `INSERT` with parameterized multi-row `VALUES` clauses in a single round-trip |
| Live dashboard latency | Dedicated live tables (1 row per device, `ON CONFLICT DO UPDATE`) — O(1) lookup instead of scanning history |
| History table growth | Monthly RANGE partitioning — each partition holds ~432M rows. Old months can be detached/archived without locking |
| Analytics query speed | Composite B-tree index `(deviceId, timestamp DESC)` enables index range scans. Partition pruning eliminates 5 of 6 monthly partitions for a 24-hour window |
| Index overhead on writes | BRIN index on `timestamp` adds negligible write cost (vs. B-tree) while still supporting time-only scans |
| Transaction safety | Dual-write (live upsert + history insert) runs in a single PostgreSQL transaction — atomic, no partial writes |
| Connection pool | Pool sized to 20 connections with 5s connect timeout — prevents saturation under concurrent ingestion |

