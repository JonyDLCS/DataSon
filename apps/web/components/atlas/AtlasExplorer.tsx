'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import type { ChoroplethSeriesResponse } from '@/lib/api';
import { AppShell } from '@/components/layout/AppShell';
import { IndicatorPicker } from '@/components/controls/IndicatorPicker';
import { TimeSlider } from '@/components/controls/TimeSlider';
import { Legend } from '@/components/maps/Legend';
import { MunicipalityPanel } from '@/components/panels/MunicipalityPanel';
import { DataSourceBadge } from '@/components/panels/DataSourceBadge';
import type { HoverInfo } from '@/components/maps/AtlasMap';
import { useAtlasParams } from '@/lib/useAtlasParams';
import {
  loadBoundaries,
  indicatorCatalogQuery,
  indicatorSeriesQuery,
  queryKeys,
} from '@/lib/atlas-data';
import { ViewModeControl } from '@/components/controls/ViewModeControl';
import { MunicipalitySearch } from '@/components/controls/MunicipalitySearch';
import { RankingList } from '@/components/charts/RankingList';
import { DistributionChart } from '@/components/charts/DistributionChart';
import { AtlasMobileSheet } from '@/components/atlas/AtlasMobileSheet';
import { MapSkeleton, PanelSkeleton } from '@/components/atlas/AtlasSkeletons';
import { Card } from '@/components/ui/Card';

const AtlasMap = dynamic(() => import('@/components/maps/AtlasMap').then((m) => m.AtlasMap), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

const EMPTY_BOUNDARIES: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

type MapFrame = {
  series: ChoroplethSeriesResponse;
  heightSeries: ChoroplethSeriesResponse;
  period: string;
};

export function AtlasExplorer() {
  const { params, setParams } = useAtlasParams();
  const { indicator, period, geo, mode, heightIndicator } = params;

  const [hoverInfo, setHoverInfo] = useState<HoverInfo>(null);
  const [hoverCode, setHoverCode] = useState<string | null>(null);
  const [flyToCode, setFlyToCode] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [lastMapFrame, setLastMapFrame] = useState<MapFrame | null>(null);
  const resetRef = useRef<(() => void) | null>(null);

  const boundariesQuery = useQuery({
    queryKey: queryKeys.boundaries,
    queryFn: loadBoundaries,
    staleTime: Infinity,
  });

  const catalogQuery = useQuery(indicatorCatalogQuery);
  const seriesQuery = useQuery(indicatorSeriesQuery(indicator));
  const { data: boundaries } = boundariesQuery;
  const { data: indicators = [] } = catalogQuery;
  const { data: series } = seriesQuery;

  const heightCode = heightIndicator ?? indicator;
  const separateHeight = heightCode !== indicator;
  const heightQuery = useQuery({
    ...indicatorSeriesQuery(heightCode),
    enabled: separateHeight,
  });
  const heightSeries = separateHeight ? heightQuery.data : series;
  const readyMapFrame = useMemo(
    () => series?.periods.includes(period) && heightSeries?.periods.includes(period)
      ? { series, heightSeries, period }
      : null,
    [series, heightSeries, period]
  );
  useEffect(() => {
    if (readyMapFrame) setLastMapFrame(readyMapFrame);
  }, [readyMapFrame]);

  const mapLoading = seriesQuery.isFetching || (separateHeight && heightQuery.isFetching);
  const mapFrame = readyMapFrame ?? (mapLoading ? lastMapFrame : null);
  const viewMode = mapFrame ? mode : 'flat';

  const municipalities = useMemo(
    () => boundaries?.features.map(({ properties: { code, name } }) => ({ code, name })) ?? [],
    [boundaries]
  );
  const geographyName = municipalities.find((municipality) => municipality.code === geo)?.name;

  const selectedIndicator = indicators.find((i) => i.code === indicator);

  const periods = useMemo(
    () =>
      series?.periods?.length
        ? series.periods
        : selectedIndicator?.available_periods ?? [],
    [series?.periods, selectedIndicator?.available_periods]
  );

  useEffect(() => {
    const available = series?.periods;
    if (available?.length && !available.includes(period)) {
      setParams({ period: available[available.length - 1] });
    }
  }, [series, period, setParams]);

  useEffect(() => {
    if (geo) setSheetOpen(true);
  }, [geo]);

  const queries = [boundariesQuery, catalogQuery, seriesQuery, ...(separateHeight ? [heightQuery] : [])];
  const failed = queries.filter((query) => query.isError && !query.isFetching);
  const loading = queries.some((query) => query.isFetching);

  const panelContent = (
    <div className="flex flex-col gap-4">
      <DataSourceBadge provenance={series?.metadata?.provenance ?? null} />
      <MunicipalityPanel
        geographyCode={geo}
        geographyName={geographyName ?? series?.geographies.find((g) => g.code === geo)?.name}
        series={series ?? null}
        period={period}
        hoverCode={hoverCode}
      />
      {series ? (
        <>
          <div>
            <h3 className="mb-2 text-xs font-medium text-muted">Ranking</h3>
            <RankingList
              series={series}
              period={period}
              selectedCode={geo}
              hoverCode={hoverCode}
              onHoverCode={setHoverCode}
              onSelectCode={(code) => {
                setParams({ geo: code });
                setFlyToCode(code);
              }}
            />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-medium text-muted">Distribution</h3>
            <DistributionChart series={series} period={period} highlightCode={geo} />
          </div>
        </>
      ) : (
        <PanelSkeleton />
      )}
    </div>
  );

  const handleSearchSelect = useCallback(
    (code: string) => {
      setParams({ geo: code });
      setFlyToCode(code);
      setSheetOpen(true);
    },
    [setParams]
  );

  return (
    <AppShell>
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0">
          <AtlasMap
            boundaries={boundaries ?? EMPTY_BOUNDARIES}
            series={mapFrame?.series ?? series ?? null}
            heightSeries={mapFrame?.heightSeries ?? heightSeries ?? null}
            period={mapFrame?.period ?? period}
            viewMode={viewMode}
            selectedCode={geo}
            hoverCode={hoverCode}
            flyToCode={flyToCode}
            showData
            showBoundaries
            onSelect={(code) => {
              setParams({ geo: code });
              if (code) setSheetOpen(true);
            }}
            onHover={setHoverInfo}
            onHoverCode={setHoverCode}
            resetRef={resetRef}
          />
        </div>

        {hoverInfo ? (
          <div className="pointer-events-none absolute bottom-20 left-1/2 z-10 hidden -translate-x-1/2 rounded-panel border border-border bg-panel/90 px-3 py-2 text-xs shadow-float backdrop-blur-xl md:block lg:bottom-6">
            <span className="font-medium text-foreground">{hoverInfo.name}</span>
            <span className="ml-2 text-accent-text">
              {hoverInfo.value?.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? '—'}
              {hoverInfo.unit ? ` ${hoverInfo.unit}` : ''}
            </span>
          </div>
        ) : null}

        <div className="pointer-events-none absolute inset-0 z-10 p-3 md:p-4">
          <div className="pointer-events-auto relative z-30 flex max-w-sm flex-col gap-2">
            <Card variant="glass" className="relative z-30 flex flex-col gap-2 overflow-visible p-3">
              <MunicipalitySearch
                municipalities={municipalities}
                onSelect={handleSearchSelect}
                onCompare={(code) => {
                  window.location.href = `/compare?geoA=${code}`;
                }}
              />
              <IndicatorPicker
                indicators={indicators}
                value={indicator}
                onChange={(code) => {
                  const ind = indicators.find((i) => i.code === code);
                  const p = ind?.available_periods.includes(period)
                    ? period
                    : ind?.available_periods[ind.available_periods.length - 1] ?? period;
                  setParams({ indicator: code, period: p, heightIndicator: null });
                }}
              />
              <TimeSlider
                periods={periods}
                value={period}
                onChange={(p) => setParams({ period: p })}
              />
              {loading ? <p className="text-center text-xs text-accent-text">Updating…</p> : null}
            </Card>
            <div className="flex items-center justify-between gap-2">
              <ViewModeControl value={mode} onChange={(m) => setParams({ mode: m })} />
              <button
                type="button"
                onClick={() => resetRef.current?.()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-panel/85 px-3 py-2 text-sm font-medium shadow-float backdrop-blur-xl hover:bg-elevated"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset view
              </button>
            </div>
          </div>

          {geo ? (
            <button
              type="button"
              className="pointer-events-auto absolute right-3 top-3 z-10 max-w-[12rem] truncate rounded-panel border border-border bg-panel/90 px-3 py-2 text-xs text-accent-text shadow-float backdrop-blur-xl lg:hidden"
              onClick={() => setSheetOpen(true)}
            >
              View {geographyName ?? 'selection'}
            </button>
          ) : null}

          <div className="pointer-events-auto absolute bottom-3 left-3 z-10 max-w-md md:bottom-4 md:left-4">
            {series ? (
              <Legend
                compact
                title={series.indicator.name}
                unit={series.indicator.unit}
                breaks={series.class_breaks}
                paletteKey={series.indicator.palette_key}
              />
            ) : null}
          </div>
        </div>

        <aside className="pointer-events-none absolute right-3 top-3 z-10 hidden w-[min(100%,22rem)] lg:block lg:right-4 lg:top-4 lg:bottom-4">
          <div className="pointer-events-auto flex max-h-full flex-col overflow-hidden rounded-panel border border-border bg-panel/90 shadow-float backdrop-blur-xl">
            <div className="overflow-y-auto p-4">{panelContent}</div>
          </div>
        </aside>

        {failed.length > 0 ? (
          <div role="status" className="absolute bottom-4 left-1/2 z-20 max-w-sm -translate-x-1/2 rounded-panel border border-warning/40 bg-panel px-3 py-2 text-xs text-warning">
            {boundariesQuery.error?.message ?? 'Some indicator data is unavailable.'}{' '}
            <button
              type="button"
              onClick={() => failed.forEach((query) => { void query.refetch(); })}
              className="rounded px-1 font-semibold underline"
            >
              Retry
            </button>
          </div>
        ) : null}
      </div>

      <AtlasMobileSheet open={sheetOpen} onOpenChange={setSheetOpen}>
        {panelContent}
        <Link
          href={`/compare?geoA=${geo ?? '26030'}`}
          className="mt-4 block text-center text-xs text-accent-text"
        >
          Open compare →
        </Link>
      </AtlasMobileSheet>
    </AppShell>
  );
}
