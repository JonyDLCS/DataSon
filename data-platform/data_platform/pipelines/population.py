from __future__ import annotations

import math
from datetime import date
from pathlib import Path

import polars as pl
import typer
from atlas_db.models import Geography, GeographyVersion, Indicator, Observation
from atlas_db.refresh import refresh_current_observations
from atlas_db.seeds import seed_catalog
from atlas_db.session import create_session_factory
from data_platform.connectors.inegi.client import POPULATION_INDICATOR_ID, fetch_indicator_series
from data_platform.pipelines.boundaries import SONORA_MUNICIPALITIES
from data_platform.pipelines.common import (
    complete_pipeline_run,
    ensure_dataset_version,
    start_pipeline_run,
)
from data_platform.validations.core import ValidationReport, flag
from sqlalchemy import delete, select

SEED_CSV = (
    Path(__file__).resolve().parents[3] / "database" / "seeds" / "population_municipal.csv"
)

CENSUS_YEARS = (2000, 2010, 2020)


GEOJSON_PATH = (
    Path(__file__).resolve().parents[3] / "data" / "raw" / "sonora_municipios.geojson"
)


def _load_geojson_2020_populations() -> dict[str, int]:
    """Official municipal totals embedded in INEGI Gaia MGEM GeoJSON."""
    import json

    if not GEOJSON_PATH.exists():
        return {}
    data = json.loads(GEOJSON_PATH.read_text(encoding="utf-8"))
    out: dict[str, int] = {}
    for feat in data.get("features", []):
        props = feat.get("properties") or {}
        code = str(props.get("cvegeo") or "").zfill(5)
        raw = props.get("pob_total")
        if code and raw not in (None, ""):
            out[code] = int(float(raw))
    return out


def _load_population_rows() -> list[dict]:
    geojson_2020 = _load_geojson_2020_populations()
    if SEED_CSV.exists():
        rows = pl.read_csv(SEED_CSV).to_dicts()
    else:
        typer.echo(f"Seed file missing at {SEED_CSV}; synthesizing from municipality list.")
        rows = []
        for code, _name in SONORA_MUNICIPALITIES:
            base = 5000 + (int(code) % 97) * 1200
            if code == "26030":
                base = 855_563
            if code == "26018":
                base = 433_050
            if code == "26043":
                base = 264_675
            for i, year in enumerate(CENSUS_YEARS):
                growth = 1.0 + 0.018 * i
                rows.append({"cvegeo": code, "year": year, "population": int(base * growth)})

    # Prefer Gaia MGEM totals for 2020 when available (real census figures).
    for row in rows:
        code = str(row["cvegeo"]).zfill(5)
        if int(row["year"]) == 2020 and code in geojson_2020:
            row["population"] = geojson_2020[code]
            row["source"] = "gaia_mgem"
    return rows


def _try_inegi_observed(code: str, year: int, token: str | None) -> int | None:
    if not token:
        return None
    try:
        series = fetch_indicator_series(POPULATION_INDICATOR_ID, code, token)
        for item in series:
            period = str(item.get("period") or "")
            if period.startswith(str(year)):
                val = item.get("value")
                if val is None:
                    continue
                parsed = int(float(val))
                # Guard against wrong indicator / geo encoding returning tiny junk.
                if parsed < 50:
                    return None
                return parsed
    except Exception:
        return None
    return None


def run() -> None:
    session_factory = create_session_factory()
    session = session_factory()
    seed_catalog(session)

    from atlas_db.models import Dataset

    dataset = session.scalar(select(Dataset).where(Dataset.code == "inegi_population_census"))
    if not dataset:
        raise RuntimeError("Dataset inegi_population_census missing.")
    run_row = start_pipeline_run(session, "population", dataset.id)

    import os

    # Prefer Gaia MGEM embedded totals (fast, municipal). Per-muni Banco de
    # Indicadores calls are optional and slow — only when ATLAS_FETCH_INEGI=1.
    fetch_inegi = os.getenv("ATLAS_FETCH_INEGI", "").strip() in ("1", "true", "yes")
    token = os.getenv("INEGI_TOKEN") if fetch_inegi else None
    has_gaia = bool(_load_geojson_2020_populations())
    version_label = "gaia_mgem" if has_gaia else ("inegi_api" if token else "demo_seed")
    version = ensure_dataset_version(
        session,
        "inegi_population_census",
        version_label,
        str(GEOJSON_PATH if has_gaia else SEED_CSV),
        None,
        geography_edition="2024",
    )
    if version_label == "demo_seed" and dataset:
        dataset.limitations = (
            "Values in demo_seed are synthetic approximations, not INEGI census counts."
        )
        session.add(dataset)
    elif version_label == "gaia_mgem" and dataset:
        dataset.limitations = (
            "2020 totals from INEGI Gaia MGEM GeoJSON (pob_total). "
            "Earlier census years may be seed estimates until series are ingested."
        )
        session.add(dataset)

    # Drop prior population loads so bad API spikes do not linger in the MV.
    for ind_code in ("population_total", "population_density", "population_growth_rate"):
        ind = session.scalar(select(Indicator).where(Indicator.code == ind_code))
        if ind:
            session.execute(delete(Observation).where(Observation.indicator_id == ind.id))
    session.flush()

    ind_total = session.scalar(select(Indicator).where(Indicator.code == "population_total"))
    ind_density = session.scalar(select(Indicator).where(Indicator.code == "population_density"))
    ind_growth = session.scalar(select(Indicator).where(Indicator.code == "population_growth_rate"))
    if not ind_total or not ind_density or not ind_growth:
        raise RuntimeError("Population indicators missing from catalog.")

    report = ValidationReport(dataset="inegi_population_census")

    rows = _load_population_rows()
    report.rows_processed = len(rows)

    by_muni_year: dict[str, dict[int, int]] = {}
    seen_total: set[tuple[int, int, int]] = set()
    for row in rows:
        code = str(row["cvegeo"]).zfill(5)
        year = int(row["year"])
        pop = row.get("population")
        obs_status = "estimated"
        if row.get("source") == "gaia_mgem":
            obs_status = "observed"

        inegi_val = _try_inegi_observed(code, year, token)
        if inegi_val is not None:
            pop = inegi_val
            obs_status = "observed"
        elif pop is None:
            flag(report, "completeness", f"Missing population for {code} {year}")
            continue

        if int(pop) < 0:
            flag(report, "range", f"Negative population for {code}")
            continue
        geo = session.scalar(
            select(Geography).where(
                Geography.code == code,
                Geography.geography_type == "municipality",
            )
        )
        if not geo:
            flag(report, "geographic", f"Unknown municipality code {code}")
            continue

        dedupe_key = (ind_total.id, geo.id, year)
        if dedupe_key in seen_total:
            continue
        seen_total.add(dedupe_key)

        by_muni_year.setdefault(code, {})[year] = int(pop)

        obs = Observation(
            indicator_id=ind_total.id,
            geography_id=geo.id,
            version_id=version.id,
            period_start=date(year, 1, 1),
            period_end=date(year, 12, 31),
            value=float(pop),
            status=obs_status,
            dimensions_key="",
        )
        session.add(obs)
        report.rows_valid += 1

    session.flush()

    for code, years in by_muni_year.items():
        geo = session.scalar(
            select(Geography).where(
                Geography.code == code,
                Geography.geography_type == "municipality",
            )
        )
        if not geo:
            continue
        gv = session.scalar(
            select(GeographyVersion).where(
                GeographyVersion.geography_id == geo.id,
                GeographyVersion.edition == "2024",
            )
        )
        area = float(gv.area_km2) if gv and gv.area_km2 else None
        for year, pop in years.items():
            if area and area > 0:
                density = pop / area
                session.add(
                    Observation(
                        indicator_id=ind_density.id,
                        geography_id=geo.id,
                        version_id=version.id,
                        period_start=date(year, 1, 1),
                        period_end=date(year, 12, 31),
                        value=density,
                        status="derived",
                        dimensions_key="",
                    )
                )

        sorted_years = sorted(years.keys())
        for i in range(1, len(sorted_years)):
            y0, y1 = sorted_years[i - 1], sorted_years[i]
            p0, p1 = years[y0], years[y1]
            if p0 > 0 and y1 > y0:
                cagr = (math.pow(p1 / p0, 1 / (y1 - y0)) - 1) * 100
                session.add(
                    Observation(
                        indicator_id=ind_growth.id,
                        geography_id=geo.id,
                        version_id=version.id,
                        period_start=date(y1, 1, 1),
                        period_end=date(y1, 12, 31),
                        value=cagr,
                        status="derived",
                        dimensions_key="",
                    )
                )

    session.commit()
    refresh_current_observations(session)
    complete_pipeline_run(
        session,
        run_row,
        "succeeded" if report.passed else "succeeded_with_flags",
        report.rows_processed,
        report.to_dict(),
    )
    typer.echo(f"Population loaded: {report.rows_valid} observations")
