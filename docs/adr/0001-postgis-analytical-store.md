# ADR 0001: PostgreSQL + PostGIS as analytical store

## Status

Accepted

## Context

SONORA ATLAS needs municipal boundaries, time-series observations, spatial joins, and API-friendly aggregations.

## Decision

Use PostgreSQL with PostGIS for all analytical and geographic data. Raw snapshots remain in Parquet/GeoParquet under `data/` (or Azure Blob in production).

## Consequences

- Single source of truth for choropleth, compare, and catalog endpoints
- Alembic migrations shared between API and pipelines via `atlas_db`
- Martin can serve vector tiles from the same database in later phases
