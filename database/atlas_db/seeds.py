from __future__ import annotations

from pathlib import Path

import yaml
from sqlalchemy import select
from sqlalchemy.orm import Session

from atlas_db.models import Dataset, DataSource, Indicator

SEEDS_DIR = Path(__file__).resolve().parent.parent / "seeds"


def load_catalog_yaml() -> dict:
    path = SEEDS_DIR / "catalog.yaml"
    with path.open(encoding="utf-8") as f:
        return yaml.safe_load(f)


def seed_catalog(session: Session) -> None:
    data = load_catalog_yaml()
    source_by_code: dict[str, DataSource] = {}
    for row in data.get("data_sources", []):
        existing = session.scalar(select(DataSource).where(DataSource.code == row["code"]))
        if existing:
            source_by_code[row["code"]] = existing
            continue
        src = DataSource(
            code=row["code"],
            name=row["name"],
            institution=row["institution"],
            base_url=row.get("base_url"),
        )
        session.add(src)
        session.flush()
        source_by_code[row["code"]] = src

    for row in data.get("datasets", []):
        if session.scalar(select(Dataset).where(Dataset.code == row["code"])):
            continue
        ds = Dataset(
            source_id=source_by_code[row["source"]].id,
            code=row["code"],
            name=row["name"],
            domain=row["domain"],
            description=row.get("description"),
            license=row.get("license"),
            source_url=row.get("source_url"),
            coverage=row.get("coverage"),
            update_frequency=row.get("update_frequency"),
            methodology=row.get("methodology"),
            limitations=row.get("limitations"),
        )
        session.add(ds)

    for row in data.get("indicators", []):
        if session.scalar(select(Indicator).where(Indicator.code == row["code"])):
            continue
        ind = Indicator(
            code=row["code"],
            name=row["name"],
            domain=row["domain"],
            unit=row.get("unit"),
            value_type=row.get("value_type"),
            geographic_resolution=row.get("geographic_resolution", "municipality"),
            description=row.get("description"),
            methodology=row.get("methodology"),
            palette_key=row.get("palette_key"),
            is_derived=row.get("is_derived", False),
            derivation=row.get("derivation"),
        )
        session.add(ind)

    session.commit()
