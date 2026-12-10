"""SIAP municipal agricultural production pipeline."""

from __future__ import annotations

from pathlib import Path

import polars as pl
import typer
from data_platform.validations.core import ValidationReport, flag

SIAP_URL_HINT = "https://nube.agricultura.gob.mx/datosAbiertos/Agricola.php"


def run(source_csv: str | None = None) -> None:
    path = Path(source_csv) if source_csv else None
    if not path or not path.exists():
        typer.secho(
            "Agriculture pipeline requires a SIAP CSV (--source-path). "
            f"Download from {SIAP_URL_HINT}",
            fg=typer.colors.YELLOW,
        )
        raise typer.Exit(code=1)

    df = pl.read_csv(path)
    report = ValidationReport(dataset="siap_production")
    report.rows_processed = len(df)
    if "superficie_cosechada" in df.columns and "superficie_sembrada" in df.columns:
        bad = df.filter(pl.col("superficie_cosechada") > pl.col("superficie_sembrada"))
        if len(bad):
            flag(report, "consistency", f"{len(bad)} rows harvested > planted")
    report.rows_valid = len(df) - report.rows_flagged
    typer.secho(
        "SIAP validation passed on CSV, but ingest into observations is not wired yet.",
        fg=typer.colors.YELLOW,
    )
    raise typer.Exit(code=1)
