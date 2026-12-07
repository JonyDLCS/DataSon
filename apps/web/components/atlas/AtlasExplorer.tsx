'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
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
import { HeightIndicatorSelect } from '@/components/controls/HeightIndicatorSelect';
import { MunicipalitySearch } from '@/components/controls/MunicipalitySearch';
import { RankingChart } from '@/components/charts/RankingChart';
import { DistributionChart } from '@/components/charts/DistributionChart';
import { MapLayerControl } from '@/components/maps/MapLayerControl';
import { AtlasMobileSheet } from '@/components/atlas/AtlasMobileSheet';
import { MapSkeleton, PanelSkeleton } from '@/components/atlas/AtlasSkeletons';
import Link from 'next/link';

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
  const [showData, setShowData] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);

  const { data: boundaries, isLoading: boundsLoading } = useQuery({
    queryKey: queryKeys.boundaries('2024'),
    queryFn: () => loadBoundaries('2024'),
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
            <h3 className="mb-2 font-heading text-xs text-white">Ranking</h3>
            <RankingChart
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
            <h3 className="mb-2 font-heading text-xs text-white">Distribution</h3>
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
      <div className="relative flex h-dvh flex-col">
        <header className="z-10 flex shrink-0 items-center justify-between border-b border-border bg-panel/80 px-3 py-2 backdrop-blur md:px-4 md:py-3">
          <div>
            <h2 className="font-heading text-lg font-semibold">Atlas</h2>
            <p className="text-xs text-muted">
              Explore Sonora — 72 municipalities
              {loading ? <span className="ml-2 text-cyan">Updating…</span> : null}
            </p>
          </div>
          <DataSourceBadge provenance={series?.metadata?.provenance ?? null} />
        </header>
        <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="relative min-h-0 min-w-0 flex-1">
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
                showData={showData}
                showBoundaries={showBoundaries}
                onSelect={(code) => {
                  setParams({ geo: code });
                  if (code) setSheetOpen(true);
                }}
                onHover={setHoverInfo}
                onHoverCode={setHoverCode}
              />
            ) : (
              <MapSkeleton />
            )}
            {hoverInfo ? (
              <div className="pointer-events-none absolute bottom-20 left-1/2 z-10 hidden -translate-x-1/2 rounded-md border border-border bg-panel/95 px-3 py-2 text-xs shadow-lg md:block lg:bottom-6">
                <span className="font-medium text-white">{hoverInfo.name}</span>
                <span className="ml-2 font-mono text-cyan">
                  {hoverInfo.value?.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? '—'}
                  {hoverInfo.unit ? ` ${hoverInfo.unit}` : ''}
                </span>
              </div>
            ) : null}
            <div className="pointer-events-none absolute left-2 right-2 top-2 z-10 flex flex-col gap-2 md:left-4 md:right-auto md:top-4 md:w-72">
              <div className="pointer-events-auto flex flex-col gap-2">
                <ViewModeControl value={mode} onChange={(m) => setParams({ mode: m })} />
                <MapLayerControl
                  dataLabel={series?.indicator.name ?? 'Indicator'}
                  showData={showData}
                  showBoundaries={showBoundaries}
                  onShowData={setShowData}
                  onShowBoundaries={setShowBoundaries}
                />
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
                {(mode === 'extruded' || mode === 'terrain' || mode === 'columns') ? (
                  <HeightIndicatorSelect
                    indicators={initialIndicators}
                    colorIndicator={indicator}
                    value={heightIndicator}
                    onChange={(h) => setParams({ heightIndicator: h })}
                  />
                ) : null}
                {series ? (
                  <Legend
                    title={series.indicator.name}
                    unit={series.indicator.unit}
                    breaks={series.class_breaks}
                    paletteKey={series.indicator.palette_key}
                  />
                ) : null}
              </div>
            </div>
            {error ? (
              <div className="absolute bottom-4 left-1/2 z-20 max-w-sm -translate-x-1/2 rounded-md border border-amber/40 bg-panel px-3 py-2 text-xs text-amber">
                {(error as Error).message} — start the API and load data pipelines.
              </div>
            ) : null}
            {geo ? (
              <button
                type="button"
                className="absolute bottom-4 left-4 z-10 rounded-md border border-cyan/40 bg-panel/90 px-3 py-2 text-xs text-cyan lg:hidden"
                onClick={() => setSheetOpen(true)}
              >
                View {series?.geographies.find((g) => g.code === geo)?.name ?? 'selection'}
              </button>
            ) : null}
          </div>
          <aside className="hidden w-96 shrink-0 overflow-y-auto border-l border-border bg-panel p-4 lg:block">
            {panelContent}
          </aside>
        </div>
        <AtlasMobileSheet open={sheetOpen} onOpenChange={setSheetOpen}>
          {panelContent}
          <Link href={`/compare?geoA=${geo ?? '26030'}`} className="mt-4 block text-center text-xs text-cyan">
            Open compare →
          </Link>
        </AtlasMobileSheet>
      </div>
    </AppShell>
  );
}