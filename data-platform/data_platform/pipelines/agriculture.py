"""SIAP municipal agricultural production pipeline."""

from __future__ import annotations

from pathlib import Path

import polars as pl
import typer
from atlas_db.seeds import seed_catalog
from atlas_db.session import create_session_factory
from data_platform.pipelines.common import complete_pipeline_run, start_pipeline_run
from data_platform.validations.core import ValidationReport, flag

SIAP_URL_HINT = "https://nube.agricultura.gob.mx/datosAbiertos/Agricola.php"


def run(source_csv: str | None = None) -> None:
    session = create_session_factory()()
    seed_catalog(session)
    report = ValidationReport(dataset="siap_production")
    path = Path(source_csv) if source_csv else None
    if path and path.exists():
        df = pl.read_csv(path)
        report.rows_processed = len(df)
        if "superficie_cosechada" in df.columns and "superficie_sembrada" in df.columns:
            bad = df.filter(pl.col("superficie_cosechada") > pl.col("superficie_sembrada"))
            if len(bad):
                flag(report, "consistency", f"{len(bad)} rows harvested > planted")
        report.rows_valid = len(df) - report.rows_flagged
    run_row = start_pipeline_run(session, "agriculture", None)
    complete_pipeline_run(session, run_row, "stub", report.rows_processed, report.to_dict())
    typer.echo(f"Agriculture pipeline ready. Download SIAP CSV from {SIAP_URL_HINT}")
