'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import type { ChoroplethResponse, IndicatorSummary } from '@/lib/api';
import { fetchJson } from '@/lib/api';
import { AppShell } from '@/components/layout/AppShell';
import { IndicatorPicker } from '@/components/controls/IndicatorPicker';
import { TimeSlider } from '@/components/controls/TimeSlider';
import { Legend } from '@/components/maps/Legend';
import { MunicipalityPanel } from '@/components/panels/MunicipalityPanel';
import { DataSourceBadge } from '@/components/panels/DataSourceBadge';
import type { HoverInfo } from '@/components/maps/AtlasMap';

const AtlasMap = dynamic(() => import('@/components/maps/AtlasMap').then((m) => m.AtlasMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-[#8FA3BC]">
      Loading map…
    </div>
  ),
});

export function AtlasExplorer({
  initialIndicators,
  initialBoundaries,
}: {
  initialIndicators: IndicatorSummary[];
  initialBoundaries: GeoJSON.FeatureCollection;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const indicator = searchParams.get('indicator') ?? 'population_density';
  const period = searchParams.get('period') ?? '2020';
  const geo = searchParams.get('geo');

  const [choropleth, setChoropleth] = useState<ChoroplethResponse | null>(null);
  const [boundaries, setBoundaries] =
    useState<GeoJSON.FeatureCollection>(initialBoundaries);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo>(null);

  // Always refresh municipal polygons on the client so we never keep a
  // cached demo grid from an earlier SSR/API response.
  useEffect(() => {
    fetchJson<GeoJSON.FeatureCollection>(
      '/geographies/boundaries?type=municipality&edition=2024'
    )
      .then((fc) => {
        if (fc?.features?.length) setBoundaries(fc);
      })
      .catch(() => undefined);
  }, []);

  const selectedIndicator = useMemo(
    () => initialIndicators.find((i) => i.code === indicator),
    [initialIndicators, indicator]
  );

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(patch).forEach(([k, v]) => {
        if (v) params.set(k, v);
        else params.delete(k);
      });
      router.replace(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchJson<ChoroplethResponse>(`/map/choropleth?indicator=${indicator}&period=${period}`)
      .then((data) => {
        if (!cancelled) setChoropleth(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [indicator, period]);

  const selectedRow = choropleth?.geographies.find((g) => g.code === geo);

  return (
    <AppShell>
      <div className="relative flex h-screen flex-col">
        <header className="z-10 flex items-center justify-between border-b border-border bg-panel/80 px-4 py-3 backdrop-blur">
          <div>
            <h2 className="font-heading text-lg font-semibold">Atlas</h2>
            <p className="text-xs text-[#8FA3BC]">
              Explore Sonora — 72 municipalities
              {loading ? <span className="ml-2 text-cyan">Updating…</span> : null}
            </p>
          </div>
          <DataSourceBadge provenance={choropleth?.metadata?.provenance ?? null} />
        </header>
        <div className="relative flex flex-1">
          <div className="relative min-w-0 flex-1">
            <AtlasMap
              boundaries={boundaries}
              choropleth={choropleth}
              selectedCode={geo}
              onSelect={(code) => updateParams({ geo: code })}
              onHover={setHoverInfo}
            />
            {hoverInfo ? (
              <div className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-md border border-border bg-panel/95 px-3 py-2 text-xs shadow-lg">
                <span className="font-medium text-white">{hoverInfo.name}</span>
                <span className="ml-2 font-mono text-cyan">
                  {hoverInfo.value?.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? '—'}
                  {hoverInfo.unit ? ` ${hoverInfo.unit}` : ''}
                </span>
              </div>
            ) : null}
            <div className="pointer-events-none absolute left-4 top-4 z-10 flex w-72 flex-col gap-3">
              <div className="pointer-events-auto">
                <IndicatorPicker
                  indicators={initialIndicators}
                  value={indicator}
                  onChange={(code) => {
                    const periods =
                      initialIndicators.find((i) => i.code === code)?.available_periods ?? [];
                    updateParams({
                      indicator: code,
                      period: periods.includes(period) ? period : periods[periods.length - 1] ?? period,
                    });
                  }}
                />
              </div>
              <div className="pointer-events-auto">
                <TimeSlider
                  periods={selectedIndicator?.available_periods ?? []}
                  value={period}
                  onChange={(p) => updateParams({ period: p })}
                />
              </div>
              {choropleth ? (
                <div className="pointer-events-auto">
                  <Legend
                    title={choropleth.indicator.name}
                    unit={choropleth.indicator.unit}
                    breaks={choropleth.class_breaks}
                    paletteKey={choropleth.indicator.palette_key}
                  />
                </div>
              ) : null}
            </div>
            {error ? (
              <div className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-md border border-amber/40 bg-panel px-3 py-2 text-xs text-amber">
                {error} — start the API and load data pipelines.
              </div>
            ) : null}
          </div>
          <aside className="w-80 shrink-0 border-l border-border bg-panel p-4">
            <MunicipalityPanel
              geographyCode={geo}
              geographyName={selectedRow?.name}
              indicator={indicator}
              choroplethValue={selectedRow?.value}
              unit={choropleth?.indicator.unit}
              rank={selectedRow?.rank}
              valueStatus={selectedRow?.status}
            />
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
