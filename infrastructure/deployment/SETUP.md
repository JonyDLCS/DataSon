# Local environment setup (Windows)

1. Install **WSL2** (`wsl --install`) and reboot.
2. Install **Docker Desktop** and enable WSL2 backend.
3. Copy `.env.example` to `.env`. Optional: set `INEGI_TOKEN` from https://www.inegi.org.mx/servicios/api-indicadores/ for live census pulls.

## Run everything in Docker

```powershell
docker compose up --build
```

Open http://localhost:3000/atlas. Migrations and first-time data loading run automatically in the `init` service.

## Develop on the host

Python 3.12 and `uv` are used via the repo virtualenv (`uv sync --all-packages`); Node.js 20+ is needed for the web app.

```powershell
docker compose up -d db
uv run alembic -c database/alembic.ini upgrade head
uv run atlas-data run seed-catalog
uv run atlas-data run boundaries --use-demo
uv run atlas-data run population
```

```powershell
# API
$env:FLASK_APP="sonora_api.app:create_app"
uv run flask run --port 5000

# Web
cd apps/web
npm run dev
```
