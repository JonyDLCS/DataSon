# Post-overhaul metrics

Re-run after deployment:

```bash
cd apps/web && npm run build
```

| Route | Page size | First Load JS |
|-------|-----------|---------------|
| `/atlas` (post) | 266 kB | 392 kB |
| `/atlas` (pre)  | 5.08 kB | 123 kB |

Atlas route size now includes deck.gl, map, and chart code in the main client bundle (still code-split via `dynamic()` for map entry). Compare [baseline-pre-overhaul.md](./baseline-pre-overhaul.md).

## Expected improvements

- Period / indicator / selection changes update URL via `history.replaceState` only (no RSC refetch).
- Boundaries fetched once per session (`staleTime: Infinity`).
- Choropleth data: one `/map/choropleth/series` request per indicator; period scrubbing is client-side.
- API responses: `Cache-Control`, `ETag` (304), gzip via `flask-compress`.