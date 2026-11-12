"""ITER demographics pipeline (age, sex, urban/rural)."""

from __future__ import annotations

import typer


def run() -> None:
    typer.secho(
        "Demographics pipeline is not implemented yet. "
        "Ingest ITER CSV from INEGI CCPV when ready.",
        fg=typer.colors.YELLOW,
    )
    raise typer.Exit(code=1)
