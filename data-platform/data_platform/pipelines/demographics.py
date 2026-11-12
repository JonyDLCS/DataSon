"""ITER demographics pipeline (age, sex, urban/rural)."""

from __future__ import annotations

import typer
from atlas_db.seeds import seed_catalog
from atlas_db.session import create_session_factory
from data_platform.pipelines.common import complete_pipeline_run, start_pipeline_run
from data_platform.validations.core import ValidationReport


def run() -> None:
    session = create_session_factory()()
    seed_catalog(session)
    report = ValidationReport(dataset="inegi_iter_demographics")
    report.rows_processed = 0
    run_row = start_pipeline_run(session, "demographics", None)
    complete_pipeline_run(session, run_row, "stub", 0, report.to_dict())
    typer.echo(
        "Demographics pipeline registered. Ingest ITER CSV from INEGI CCPV into observations with dimension slices."
    )
