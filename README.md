# SONORA ATLAS

Geospatial intelligence and data visualization platform for Sonora, Mexico.

## Stack

- **Web**: Next.js (App Router), MapLibre GL, deck.gl, ECharts, Tailwind, shadcn/ui
- **API**: Flask, SQLAlchemy 2, GeoAlchemy2
- **Data**: Python ETL (GeoPandas, Polars), PostgreSQL + PostGIS
- **Ops**: Docker Compose, GitHub Actions

## Quick start

### Run everything with Docker

Only Docker Desktop is required (WSL2 backend on Windows).

```bash
docker compose up --build
```

Open [http://localhost:3000/atlas](http://localhost:3000/atlas). The API is also reachable at [http://localhost:5000/swagger-ui](http://localhost:5000/swagger-ui).

On start-up the `init` service applies migrations and seeds the catalog. If the database is empty it also loads boundaries (from `data/raw/sonora_municipios.geojson` when that file exists, otherwise the demo grid) and population. A database that already has data is left as it is.

- Stop: `docker compose down` (add `-v` to also delete the database volume).
- After changing code: `docker compose up --build` again. The containers run production builds, so there is no hot reload.
- Run a pipeline by hand: `docker compose run --rm init atlas-data run population`.
- `INEGI_TOKEN` and `SECRET_KEY` are read from `.env` if it exists.

### Develop on the host (hot reload)

Prerequisites: Node.js 20+, Python 3.12+ with [uv](https://docs.astral.sh/uv/), and Docker Desktop for the database.

```bash
cp .env.example .env
docker compose up -d db
uv sync
uv run alembic -c database/alembic.ini upgrade head
uv run atlas-data run seed-catalog
uv run atlas-data run boundaries --use-demo
# or real boundaries: uv run atlas-data run boundaries --source-path ./data/raw/marco_2024.zip
uv run atlas-data run population
```

Then start the two dev servers (stop the Docker `api` and `web` containers first, since they use the same ports):

```bash
# Terminal 1 — API
uv run flask --app sonora_api.app:create_app run --port 5000 --debug

# Terminal 2 — Web
cd apps/web && npm install && npm run dev
```

Open [http://localhost:3000/atlas](http://localhost:3000/atlas).

## Documentation

- [Architecture ADRs](docs/adr/)
- [Data dictionary](docs/data-dictionary/)
- [Data sources](docs/sources/)

## License

MIT (application code). Government datasets retain their original licenses.
