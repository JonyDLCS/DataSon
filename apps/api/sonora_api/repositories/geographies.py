from __future__ import annotations

import json

from atlas_db.models import Geography
from sqlalchemy import select, text
from sqlalchemy.orm import Session


def boundaries_geojson(
    session: Session,
    geography_type: str = "municipality",
    edition: str = "2024",
    tolerance: float = 0.0003,
) -> dict:
    stmt = text(
        """
        SELECT jsonb_build_object(
            'type', 'FeatureCollection',
            'features', COALESCE(jsonb_agg(feature), '[]'::jsonb)
        )
        FROM (
            SELECT jsonb_build_object(
                'type', 'Feature',
                'properties', jsonb_build_object(
                    'code', g.code,
                    'name', g.name,
                    'geography_type', g.geography_type,
                    'area_km2', gv.area_km2,
                    'centroid', ST_AsGeoJSON(ST_PointOnSurface(gv.geom))::jsonb
                ),
                'geometry', ST_AsGeoJSON(
                    ST_SimplifyPreserveTopology(gv.geom, :tolerance)
                )::jsonb
            ) AS feature
            FROM geographies g
            INNER JOIN geography_versions gv ON gv.geography_id = g.id
            WHERE g.geography_type = :geo_type AND gv.edition = :edition
        ) sub
        """
    )
    raw = session.execute(
        stmt,
        {"geo_type": geography_type, "edition": edition, "tolerance": tolerance},
    ).scalar()
    if raw is None:
        return {"type": "FeatureCollection", "features": []}
    if isinstance(raw, str):
        return json.loads(raw)
    return dict(raw)


def get_geography(session: Session, code: str) -> Geography | None:
    return session.scalar(select(Geography).where(Geography.code == code))


def list_geographies(session: Session, geography_type: str = "municipality") -> list[dict]:
    rows = session.scalars(
        select(Geography)
        .where(Geography.geography_type == geography_type)
        .order_by(Geography.name)
    ).all()
    return [{"code": g.code, "name": g.name, "geography_type": g.geography_type} for g in rows]
