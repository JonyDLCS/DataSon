# Pre-overhaul baseline (2026-12-07)

Recorded before the 3D/performance/responsive overhaul.

## Architecture notes (code review)

- Atlas URL updates via `router.replace` → full RSC refetch (`force-dynamic`, `cache: no-store`).
- Boundaries fetched on SSR and again in client `useEffect`.
- Choropleth: one HTTP request per `indicator` + `period` pair; no client cache.
- Hover lifts state to parent on every mousemove.
- ECharts: full bundle via `echarts-for-react`.
- deck.gl: installed but `DeckExtrusionOverlay` is a stub.
- API: no gzip; SimpleCache only; N+1 `available_periods` on `/indicators`.

## Bundle (`npm run build`, pre-overhaul)

| Route   | Page size | First Load JS |
|---------|-----------|---------------|
| `/atlas` | 5.08 kB  | 123 kB        |

Note: MapLibre/deck.gl load via dynamic import on the client (not fully reflected in route First Load JS).

## Network behavior (manual)

1. Open DevTools → Network, preserve log.
2. Load `/atlas?indicator=population_density&period=2020`.
3. Drag period slider: expect document/navigation + boundaries + choropleth per tick (pre-overhaul).

## Lighthouse

Run locally with API + DB up: `npx lighthouse http://localhost:3000/atlas?indicator=population_density&period=2020 --only-categories=performance --chrome-flags="--headless"`.

Post-overhaul: period changes should not trigger document requests; boundaries once per session (cached).