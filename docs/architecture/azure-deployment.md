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

1. Run `python infrastructure/docker/bootstrap.py` as a one-off job with the API image and the production `DATABASE_URL`. It applies migrations, loads the bundled municipal GeoJSON, replaces demo boundaries if present, and seeds population if needed.
2. Execute the remaining domain pipelines.
3. Enable Martin tile profile in Compose or deploy MapLibre Martin container for vector tiles.
4. Verify `/health`, the municipal outlines in `/atlas`, and choropleth latency under 500 ms with Flask-Caching enabled.
