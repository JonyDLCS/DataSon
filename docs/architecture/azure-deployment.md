# Azure deployment (Milestone G)

## Resources

| Component | Azure service |
| --------- | ------------- |
| PostGIS | Azure Database for PostgreSQL Flexible Server + `CREATE EXTENSION postgis` |
| API | Azure Container Apps (`infrastructure/docker/api.Dockerfile`) |
| Web | Static Web Apps or Container Apps (`infrastructure/docker/web.Dockerfile`) |
| Pipelines | Container Apps Jobs (`uv run atlas-data run …`) |
| Raw snapshots | Azure Blob Storage via `adlfs` / `AZURE_STORAGE_CONNECTION_STRING` |
| Monitoring | Application Insights linked to Container Apps |

## Environment variables

- `DATABASE_URL`
- `INEGI_TOKEN`
- `SECRET_KEY`
- `API_URL` (web → API)
- `AZURE_STORAGE_CONNECTION_STRING`

## Post-deploy checklist

1. Run Alembic migrations against flexible server.
2. Execute boundaries + population jobs, then domain pipelines.
3. Enable Martin tile profile in Compose or deploy MapLibre Martin container for vector tiles.
4. Verify `/health` and choropleth latency under 500 ms with Flask-Caching enabled.
