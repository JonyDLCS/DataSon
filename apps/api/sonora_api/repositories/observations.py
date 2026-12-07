from __future__ import annotations

from atlas_db.models import Dataset, DatasetVersion, Geography, Indicator, Observation
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session


def get_indicator(session: Session, code: str) -> Indicator | None:
    return session.scalar(select(Indicator).where(Indicator.code == code))


def list_indicators(session: Session, domain: str | None = None) -> list[Indicator]:
    stmt = select(Indicator).order_by(Indicator.domain, Indicator.name)
    if domain:
        stmt = stmt.where(Indicator.domain == domain)
    return list(session.scalars(stmt).all())


def periods_by_indicator(session: Session) -> dict[str, list[str]]:
    """All distinct period years per indicator code (single query)."""
    stmt = text(
        """
        SELECT i.code, to_char(mv.period_start, 'YYYY') AS yr
        FROM mv_current_observations mv
        INNER JOIN indicators i ON i.id = mv.indicator_id
        WHERE mv.dimensions_key = ''
        GROUP BY i.code, yr
        ORDER BY i.code, yr
        """
    )
    out: dict[str, list[str]] = {}
    for code, yr in session.execute(stmt).all():
        out.setdefault(code, []).append(yr)
    return out


def available_periods(session: Session, indicator_code: str) -> list[str]:
    stmt = (
        select(func.distinct(func.to_char(Observation.period_start, "YYYY")))
        .join(Indicator, Indicator.id == Observation.indicator_id)
        .where(Indicator.code == indicator_code, Observation.dimensions_key == "")
        .order_by(text("1"))
    )
    return [row[0] for row in session.execute(stmt).all()]


def current_observations_for_period(
    session: Session,
    indicator_code: str,
    period: str,
    dimensions_key: str = "",
) -> list[tuple[Geography, float | None, str]]:
    """Returns geography, value, status from mv_current_observations."""
    stmt = text(
        """
        SELECT g.code, g.name, g.geography_type, mv.value, mv.status
        FROM mv_current_observations mv
        INNER JOIN indicators i ON i.id = mv.indicator_id
        INNER JOIN geographies g ON g.id = mv.geography_id
        WHERE i.code = :indicator
          AND mv.dimensions_key = :dimensions_key
          AND to_char(mv.period_start, 'YYYY') = :period
          AND g.geography_type = :geo_type
        ORDER BY g.name
        """
    )
    rows = session.execute(
        stmt,
        {
            "indicator": indicator_code,
            "period": period,
            "dimensions_key": dimensions_key,
            "geo_type": "municipality",
        },
    ).all()
    results = []
    for row in rows:
        geo = Geography(code=row[0], name=row[1], geography_type=row[2])
        results.append((geo, float(row[3]) if row[3] is not None else None, row[4]))
    return results


def all_values_for_indicator(
    session: Session, indicator_code: str, dimensions_key: str = ""
) -> list[float]:
    stmt = text(
        """
        SELECT mv.value
        FROM mv_current_observations mv
        INNER JOIN indicators i ON i.id = mv.indicator_id
        INNER JOIN geographies g ON g.id = mv.geography_id
        WHERE i.code = :indicator
          AND mv.dimensions_key = :dimensions_key
          AND g.geography_type = 'municipality'
          AND mv.value IS NOT NULL
        """
    )
    return [
        float(r[0])
        for r in session.execute(
            stmt, {"indicator": indicator_code, "dimensions_key": dimensions_key}
        ).all()
    ]


def time_series(
    session: Session, indicator_code: str, geography_code: str
) -> list[dict]:
    stmt = text(
        """
        SELECT mv.period_start, mv.period_end, mv.value, mv.status
        FROM mv_current_observations mv
        INNER JOIN indicators i ON i.id = mv.indicator_id
        INNER JOIN geographies g ON g.id = mv.geography_id
        WHERE i.code = :indicator
          AND g.code = :geo_code
          AND mv.dimensions_key = ''
        ORDER BY mv.period_start
        """
    )
    rows = session.execute(stmt, {"indicator": indicator_code, "geo_code": geography_code})
    return [
        {
            "period_start": row[0].isoformat(),
            "period_end": row[1].isoformat(),
            "value": float(row[2]) if row[2] is not None else None,
            "status": row[3],
        }
        for row in rows
    ]


def observations_all_periods(
    session: Session,
    indicator_code: str,
    dimensions_key: str = "",
    geo_type: str = "municipality",
) -> list[tuple[str, str, str, float | None, str]]:
    """code, name, period (YYYY), value, status for all periods."""
    stmt = text(
        """
        SELECT g.code, g.name, to_char(mv.period_start, 'YYYY'), mv.value, mv.status
        FROM mv_current_observations mv
        INNER JOIN indicators i ON i.id = mv.indicator_id
        INNER JOIN geographies g ON g.id = mv.geography_id
        WHERE i.code = :indicator
          AND mv.dimensions_key = :dimensions_key
          AND g.geography_type = :geo_type
        ORDER BY g.name, mv.period_start
        """
    )
    rows = session.execute(
        stmt,
        {
            "indicator": indicator_code,
            "dimensions_key": dimensions_key,
            "geo_type": geo_type,
        },
    ).all()
    return [
        (row[0], row[1], row[2], float(row[3]) if row[3] is not None else None, row[4])
        for row in rows
    ]


def provenance_for_indicator(session: Session, indicator_code: str) -> dict | None:
    stmt = (
        select(Dataset, DatasetVersion)
        .join(DatasetVersion, DatasetVersion.dataset_id == Dataset.id)
        .join(Observation, Observation.version_id == DatasetVersion.id)
        .join(Indicator, Indicator.id == Observation.indicator_id)
        .where(Indicator.code == indicator_code)
        .order_by(DatasetVersion.retrieved_at.desc())
        .limit(1)
    )
    row = session.execute(stmt).first()
    if not row:
        return None
    dataset, version = row
    if version.version in ("inegi_api", "gaia_mgem"):
        data_quality = "inegi"
    elif version.version == "demo_seed":
        data_quality = "demo_estimate"
    else:
        data_quality = "mixed"

    return {
        "dataset": dataset.code,
        "dataset_name": dataset.name,
        "version": version.version,
        "data_quality": data_quality,
        "limitations": dataset.limitations,
        "retrieved_at": version.retrieved_at.isoformat() if version.retrieved_at else None,
        "source_url": dataset.source_url,
    }
