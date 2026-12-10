import { queryOptions } from '@tanstack/react-query';
import { ApiRequestError, fetchJson } from '@/lib/api';
import type { ChoroplethSeriesResponse, IndicatorSummary } from '@/lib/api';

const BOUNDARIES_URL = '/geography/sonora-municipalities-2024-v1.geojson';

export const queryKeys = {
  boundaries: ['boundaries', BOUNDARIES_URL] as const,
  series: (indicator: string) => ['choropleth-series', indicator] as const,
  indicators: ['indicators'] as const,
  observations: (indicator: string, geo: string) =>
    ['observations', indicator, geo] as const,
};

type MunicipalityBoundaries = GeoJSON.FeatureCollection<
  GeoJSON.Polygon | GeoJSON.MultiPolygon,
  { code: string; name: string; centroid: GeoJSON.Point }
>;

export async function loadBoundaries(): Promise<MunicipalityBoundaries> {
  const response = await fetch(BOUNDARIES_URL);
  if (!response.ok) {
    throw new Error('Could not load municipal outlines. Try reloading the page.');
  }
  return response.json();
}

const liveQuery = {
  retry: (failures: number, error: Error) =>
    failures < 2 &&
    (!(error instanceof ApiRequestError) || error.status >= 500 || error.status === 408 || error.status === 429),
  retryDelay: (attempt: number) => (attempt === 0 ? 5_000 : 15_000),
};

function fetchLive<T>(path: string, signal: AbortSignal) {
  return fetchJson<T>(path, { signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]) });
}

export const indicatorCatalogQuery = queryOptions({
  ...liveQuery,
  queryKey: queryKeys.indicators,
  queryFn: ({ signal }) => fetchLive<IndicatorSummary[]>('/indicators', signal),
});

export const indicatorSeriesQuery = (indicator: string) => queryOptions({
  ...liveQuery,
  queryKey: queryKeys.series(indicator),
  queryFn: ({ signal }) => fetchLive<ChoroplethSeriesResponse>(
    `/map/choropleth/series?indicator=${encodeURIComponent(indicator)}`,
    signal,
  ),
});

export function valuesForPeriod(
  series: ChoroplethSeriesResponse | undefined,
  period: string
) {
  const map = new Map<string, { value: number | null; name: string; rank: number | null; status: string }>();
  series?.geographies.forEach((g) => {
    const cell = g.values[period];
    map.set(g.code, {
      value: cell?.value ?? null,
      name: g.name,
      rank: cell?.rank ?? null,
      status: cell?.status ?? 'missing',
    });
  });
  return map;
}

export function numericValuesForPeriod(series: ChoroplethSeriesResponse | undefined, period: string) {
  return (
    series?.geographies
      .map((g) => g.values[period]?.value)
      .filter((v): v is number => v != null) ?? []
  );
}
