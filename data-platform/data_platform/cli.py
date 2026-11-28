from __future__ import annotations

import typer
from dotenv import load_dotenv

load_dotenv()

app = typer.Typer(
    help="SONORA ATLAS data platform CLI",
    no_args_is_help=True,
)


@app.callback()
def main() -> None:
    """Load and validate Sonora Atlas datasets."""


@app.command("run")
def run_pipeline(
    name: str = typer.Argument(..., help="Pipeline name (boundaries, population, seed-catalog, …)"),
    edition: str = typer.Option("2024", help="Geography edition"),
    source_path: str | None = typer.Option(None, help="Local zip/shp/csv path"),
    use_demo: bool = typer.Option(False, help="Load demo grid municipalities (dev only)"),
) -> None:
    if name == "boundaries":
        from data_platform.pipelines.boundaries import run as run_boundaries

        run_boundaries(edition=edition, source_path=source_path, use_demo=use_demo)
    elif name == "population":
        from data_platform.pipelines.population import run as run_population

        run_population()
    elif name == "demographics":
        from data_platform.pipelines.demographics import run as run_demographics

        run_demographics()
    elif name == "agriculture":
        from data_platform.pipelines.agriculture import run as run_agriculture

        run_agriculture(source_csv=source_path)
    elif name == "economy":
        from data_platform.pipelines.economy import run as run_economy

        run_economy()
    elif name == "environment":
        from data_platform.pipelines.environment import run as run_environment

        run_environment()
    elif name == "seed-catalog":
        from atlas_db.seeds import seed_catalog
        from atlas_db.session import get_session

        seed_catalog(get_session())
        typer.echo("Catalog seeded.")
    else:
        raise typer.BadParameter(f"Unknown pipeline: {name}")


if __name__ == "__main__":
    app()
