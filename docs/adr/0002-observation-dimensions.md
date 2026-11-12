# ADR 0002: Observation dimensions (JSONB + dimensions_key)

## Status

Accepted

## Context

SIAP agricultural data breaks down by crop, cycle, and irrigation regime. Census ITER breaks down by age and sex. A single flat observations table needs a consistent way to represent these slices.

## Decision

- Add `dimensions` and `dimension_members` lookup tables for catalog metadata.
- Store slice values on each observation in `observations.dimensions` (JSONB) with a normalized `dimensions_key` string (sorted keys) for uniqueness.
- Default `dimensions_key` is empty string for totals.

## Consequences

- Choropleth queries filter `dimensions_key = ''` unless a breakdown is explicitly selected.
- SIAP pipelines populate dimension members as they are discovered.
