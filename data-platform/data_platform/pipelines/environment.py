"""CONAGUA reservoirs, drought monitor, SMN climate, CONANP protected areas."""

from __future__ import annotations

import typer
from atlas_db.seeds import seed_catalog
from atlas_db.session import create_session_factory
from data_platform.pipelines.common import complete_pipeline_run, start_pipeline_run
from data_platform.validations.core import ValidationReport


def run() -> None:
    session = create_session_factory()()
    seed_catalog(session)
    report = ValidationReport(dataset="conagua_water")
    run_row = start_pipeline_run(session, "environment", None)
    complete_pipeline_run(session, run_row, "stub", 0, report.to_dict())
    typer.echo(
        "Environment pipeline: load reservoirs, drought, rainfall, and aquifers as separate indicators."
    )
