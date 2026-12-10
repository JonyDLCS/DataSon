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

## Static municipal outlines

Local production builds, December 10, 2026. Ten first visits per build in fresh Chrome contexts, alternating the order after a warm-up. Both builds used the same local Flask API and PostGIS database, the flat map with population density for 2020, and a fixed basemap style to remove external tile timing from the comparison.

| Metric | Before | Static outlines |
| --- | ---: | ---: |
| Median navigation to first municipality hover result | 2,671 ms | 2,392 ms |
| Median outline request duration | 243 ms | 153 ms |
| Compressed outline response body | 169,870 bytes | 144,798 bytes |

The first hover result confirms that MapLibre can render and pick a municipality. The browser still requested the indicator series from `/api/v1/map/choropleth/series` on every measured visit. The outline request now goes to the versioned static asset, with a one-year immutable cache lifetime. These timings are from the local stack, with production CDN and network timings pending.
