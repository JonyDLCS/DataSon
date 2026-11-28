# SONORA ATLAS

Geospatial intelligence and data visualization platform for Sonora, Mexico.

## Stack

- **Web**: Next.js (App Router), MapLibre GL, deck.gl, ECharts, Tailwind, shadcn/ui
- **API**: Flask, SQLAlchemy 2, GeoAlchemy2
- **Data**: Python ETL (GeoPandas, Polars), PostgreSQL + PostGIS
- **Ops**: Docker Compose, GitHub Actions

## Quick start

### Prerequisites

- Node.js 20+
- Python 3.12+ and [uv](https://docs.astral.sh/uv/)
- Docker Desktop (WSL2 backend on Windows)

### Setup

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

### Run locally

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
