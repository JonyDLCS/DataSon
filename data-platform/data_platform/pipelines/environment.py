"""CONAGUA reservoirs, drought monitor, SMN climate, CONANP protected areas."""

from __future__ import annotations

import typer


def run() -> None:
    typer.secho(
        "Environment pipeline is not implemented yet. Load CONAGUA/SMN datasets separately.",
        fg=typer.colors.YELLOW,
    )
    raise typer.Exit(code=1)
