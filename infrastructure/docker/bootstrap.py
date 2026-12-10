"""One-shot start-up job for Docker Compose.

Applies migrations, seeds the catalog, replaces demo boundaries with real
boundaries, and loads population when the database has no observations.
"""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

from data_platform.pipelines.boundaries import BOUNDARIES_EDITION, DEMO_BOUNDARIES_URI
from sqlalchemy import create_engine, text

ROOT = Path(__file__).resolve().parents[2]


def run(*cmd: str) -> None:
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True, cwd=ROOT)


def main() -> None:
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is required to initialize the database.")

    run("alembic", "-c", "database/alembic.ini", "upgrade", "head")
    run("atlas-data", "run", "seed-catalog")

    engine = create_engine(database_url)
    with engine.connect() as conn:
        boundaries, demo_boundaries = conn.execute(
            text(
                """
                SELECT EXISTS (
                    SELECT 1 FROM geography_versions gv
                    JOIN geographies g ON g.id = gv.geography_id
                    WHERE gv.edition = :edition AND gv.geom IS NOT NULL
                        AND g.geography_type = 'municipality' AND g.code LIKE '26%'
                ), EXISTS (
                    SELECT 1 FROM dataset_versions dv
                    JOIN datasets d ON d.id = dv.dataset_id
                    WHERE d.code = 'inegi_marco_geoestadistico'
                        AND dv.version = :edition AND dv.raw_uri = :demo_uri
                )
                """
            ),
            {"edition": BOUNDARIES_EDITION, "demo_uri": DEMO_BOUNDARIES_URI},
        ).one()
        observations = conn.execute(text("SELECT count(*) FROM observations")).scalar()
    engine.dispose()

    if boundaries and not demo_boundaries:
        print("Municipal boundaries already loaded; skipping.", flush=True)
    else:
        command = ["atlas-data", "run", "boundaries", "--edition", BOUNDARIES_EDITION]
        source = os.getenv("ATLAS_BOUNDARIES_PATH")
        if source:
            command.extend(["--source-path", source])
        run(*command)

    if observations:
        print(f"Observations already loaded ({observations}); skipping.", flush=True)
    else:
        run("atlas-data", "run", "population")


if __name__ == "__main__":
    main()
