"""One-shot start-up job for Docker Compose.

Applies migrations, seeds the catalog, and loads boundaries and population
only when the database has none, so an existing database is never overwritten.
"""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

from sqlalchemy import create_engine, text

ROOT = Path(__file__).resolve().parents[2]
REAL_BOUNDARIES = ROOT / "data" / "raw" / "sonora_municipios.geojson"


def run(*cmd: str) -> None:
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True, cwd=ROOT)


def main() -> None:
    run("alembic", "-c", "database/alembic.ini", "upgrade", "head")
    run("atlas-data", "run", "seed-catalog")

    engine = create_engine(os.environ["DATABASE_URL"])
    with engine.connect() as conn:
        boundaries = conn.execute(
            text("SELECT count(*) FROM geography_versions WHERE geom IS NOT NULL")
        ).scalar()
        observations = conn.execute(text("SELECT count(*) FROM observations")).scalar()
    engine.dispose()

    if boundaries:
        print(f"Boundaries already loaded ({boundaries}); skipping.", flush=True)
    else:
        source = os.getenv("ATLAS_BOUNDARIES_PATH") or (
            str(REAL_BOUNDARIES) if REAL_BOUNDARIES.exists() else ""
        )
        if source:
            run("atlas-data", "run", "boundaries", "--source-path", source)
        else:
            print("No boundary file in data/raw; loading the demo grid.", flush=True)
            run("atlas-data", "run", "boundaries", "--use-demo")

    if observations:
        print(f"Observations already loaded ({observations}); skipping.", flush=True)
    else:
        run("atlas-data", "run", "population")


if __name__ == "__main__":
    main()
