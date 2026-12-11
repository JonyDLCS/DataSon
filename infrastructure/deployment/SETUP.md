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
uv run atlas-data run boundaries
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

## Vercel, Render, and Neon production

Use the `master` branch of the GitHub repository for production. Pull requests run the Python and web checks, including an import into a temporary PostGIS database that starts with the demo grid.

### Vercel

- Set the root directory to `apps/web` and track `master` in the Production environment.
- Set the Production variable `API_URL` to the HTTPS origin of the Render API, without the `/api/v1` suffix. Redeploy Vercel if that setting changes.

### Render

- Track `master` and set Auto-Deploy to **After CI Checks Pass**. For the Docker runtime, use the repository root as the build context and `infrastructure/docker/api.Dockerfile` as the Dockerfile path.
- Set `DATABASE_URL` to the Neon production database connection string and use `/health` for the health check.
- On a paid Render service, set the pre-deploy command to `python infrastructure/docker/bootstrap.py` for Docker or `uv run python infrastructure/docker/bootstrap.py` for the native Python runtime. Use a direct Neon connection for the release.

### GitHub-managed Neon updates

If Render pre-deploy is unavailable, use the optional `Update production Neon database` job in the CI workflow. Create a GitHub Actions environment named `production`, add its `NEON_DATABASE_URL` secret using Neon's direct connection string for the same production database, and create the repository Actions variable `DATASON_DEPLOY_NEON` with the value `true`. The connection role must be able to run the app's migrations, which enable PostGIS, and update the app's tables.

Use a single database release path. When Render handles pre-deploy, leave `DATASON_DEPLOY_NEON` unset. When GitHub handles it, the job runs on pushes to `master` after both CI jobs pass, and Render waits for the workflow's checks before deploying.

The release command runs Alembic and replaces demo municipal geometries with the bundled GeoJSON in PostGIS. The atlas loads the outlines from Vercel at `/geography/sonora-municipalities-2024-v1.geojson` and reads indicator values through the Render API. After deployment, open `/atlas` on Vercel and check both the outlines and the indicator legend.

Importing real boundaries also recalculates existing derived population densities for that edition. To repair density in a database that already has real boundaries, run `uv run atlas-data run boundaries --source-path database/seeds/sonora_municipios.geojson` against that database. The command uses existing population counts and preserves them.

When the source boundaries change, bump the versioned filename in `scripts/build_atlas_boundaries.py`, the frontend loader, the Next.js cache rule, and the CI asset check. Run `uv run python scripts/build_atlas_boundaries.py` and include the new file in the release. Browsers can cache each version for a year.
