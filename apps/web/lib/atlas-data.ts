import { fetchJson } from '@/lib/api';
import type { ChoroplethSeriesResponse, IndicatorSummary } from '@/lib/api';

export const queryKeys = {
  boundaries: (edition: string) => ['boundaries', edition] as const,
  series: (indicator: string) => ['choropleth-series', indicator] as const,
  indicators: ['indicators'] as const,
  municipalities: ['municipalities'] as const,
  observations: (indicator: string, geo: string) =>
    ['observations', indicator, geo] as const,
};

export async function loadBoundaries(edition = '2024') {
  return fetchJson<GeoJSON.FeatureCollection>(
    `/geographies/boundaries?type=municipality&edition=${edition}`
  );
}

export async function loadChoroplethSeries(indicator: string) {
  return fetchJson<ChoroplethSeriesResponse>(`/map/choropleth/series?indicator=${indicator}`);
}

export async function loadIndicators() {
  return fetchJson<IndicatorSummary[]>('/indicators');
}

export async function loadMunicipalities() {
  return fetchJson<Array<{ code: string; name: string }>>('/geographies?type=municipality');
}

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