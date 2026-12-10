'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import type { IndicatorSummary } from '@/lib/api';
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
  loadChoroplethSeries,
  loadMunicipalities,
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

export function AtlasExplorer({
  initialIndicators,
}: {
  initialIndicators: IndicatorSummary[];
}) {
  const { params, setParams } = useAtlasParams();
  const { indicator, period, geo, mode, heightIndicator } = params;

  const [hoverInfo, setHoverInfo] = useState<HoverInfo>(null);
  const [hoverCode, setHoverCode] = useState<string | null>(null);
  const [flyToCode, setFlyToCode] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const resetRef = useRef<(() => void) | null>(null);

  const { data: boundaries, isLoading: boundsLoading, error: boundariesError } = useQuery({
    queryKey: queryKeys.boundaries,
    queryFn: loadBoundaries,
    staleTime: Infinity,
  });

  const { data: series, isLoading: seriesLoading, error } = useQuery({
    queryKey: queryKeys.series(indicator),
    queryFn: () => loadChoroplethSeries(indicator),
  });

  const heightCode = heightIndicator ?? indicator;
  const { data: heightSeries } = useQuery({
    queryKey: queryKeys.series(heightCode),
    queryFn: () => loadChoroplethSeries(heightCode),
    enabled: heightCode !== indicator,
  });

  const { data: municipalities = [] } = useQuery({
    queryKey: queryKeys.municipalities,
    queryFn: loadMunicipalities,
    staleTime: Infinity,
  });

  const selectedIndicator = useMemo(
    () => initialIndicators.find((i) => i.code === indicator),
    [initialIndicators, indicator]
  );

  const periods = useMemo(
    () =>
      series?.periods?.length
        ? series.periods
        : selectedIndicator?.available_periods ?? [],
    [series?.periods, selectedIndicator?.available_periods]
  );

  useEffect(() => {
    if (periods.length && !periods.includes(period)) {
      setParams({ period: periods[periods.length - 1] });
    }
  }, [periods, period, setParams]);

  useEffect(() => {
    if (geo) setSheetOpen(true);
  }, [geo]);

  const loading = boundsLoading || seriesLoading;

  const panelContent = (
    <div className="flex flex-col gap-4">
      <DataSourceBadge provenance={series?.metadata?.provenance ?? null} />
      <MunicipalityPanel
        geographyCode={geo}
        geographyName={series?.geographies.find((g) => g.code === geo)?.name}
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
          {boundaries ? (
            <AtlasMap
              boundaries={boundaries}
              series={series ?? null}
              heightSeries={heightSeries ?? series ?? null}
              period={period}
              viewMode={mode}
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
          ) : (
            <MapSkeleton />
          )}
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
                indicators={initialIndicators}
                value={indicator}
                onChange={(code) => {
                  const ind = initialIndicators.find((i) => i.code === code);
                  const p = ind?.available_periods.includes(period)
                    ? period
                    : ind?.available_periods[ind.available_periods.length - 1] ?? period;
                  setParams({ indicator: code, period: p });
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
              View {series?.geographies.find((g) => g.code === geo)?.name ?? 'selection'}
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

        {boundariesError || error ? (
          <div className="absolute bottom-4 left-1/2 z-20 max-w-sm -translate-x-1/2 rounded-panel border border-warning/40 bg-panel px-3 py-2 text-xs text-warning">
            {boundariesError?.message ?? (error as Error).message}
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
