'use client';

import { Suspense, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { fetchJson, type IndicatorSummary, type MunicipalityRef } from '@/lib/api';
import { MetricComparison } from '@/components/dashboard/MetricComparison';
import { Card } from '@/components/ui/Card';
import { SELECT_CLASS } from '@/components/ui/selectStyles';
import { COMPARE_A, COMPARE_B } from '@/lib/chart-theme';

const COMPARED = ['population_total', 'population_density', 'population_growth_rate'];

const COLOR_A = COMPARE_A;
const COLOR_B = COMPARE_B;

const CompareTrendChart = dynamic(
  () => import('@/components/charts/CompareTrendChart').then((m) => m.CompareTrendChart),
  { ssr: false }
);

type ComparisonBlock = {
  indicator: { code: string; name: string; unit: string };
  period: string;
  municipalities: Array<{
    code: string;
    name?: string;
    value: number | null;
    status: string;
  }>;
};

type TrendPoint = { label: string; value: number | null };

function loadTrend(indicator: string, geography: string): Promise<TrendPoint[]> {
  return fetchJson<{ series: Array<{ period_start: string; value: number | null }> }>(
    `/observations?indicator=${indicator}&geography=${geography}`
  )
    .then((d) => d.series.map((s) => ({ label: s.period_start.slice(0, 4), value: s.value })))
    .catch(() => []);
}

function ComparePageInner() {
  const searchParams = useSearchParams();
  const [municipalities, setMunicipalities] = useState<MunicipalityRef[]>([]);
  const [geoA, setGeoA] = useState(searchParams.get('geoA') ?? '26030');
  const [geoB, setGeoB] = useState('26018');
  const [period, setPeriod] = useState('2020');
  const [periods, setPeriods] = useState<string[]>(['2000', '2010', '2020']);
  // null until the first response, so loading is not shown as "no data".
  const [comparisons, setComparisons] = useState<ComparisonBlock[] | null>(null);
  const [trendDataA, setTrendDataA] = useState<TrendPoint[]>([]);
  const [trendDataB, setTrendDataB] = useState<TrendPoint[]>([]);

  useEffect(() => {
    fetchJson<MunicipalityRef[]>('/geographies?type=municipality')
      .then(setMunicipalities)
      .catch(() => setMunicipalities([]));
    fetchJson<IndicatorSummary[]>('/indicators')
      .then((list) => {
        const years = new Set<string>();
        list
          .filter((item) => COMPARED.includes(item.code))
          .forEach((item) => item.available_periods.forEach((year) => years.add(year)));
        const sorted = [...years].sort();
        if (sorted.length) setPeriods(sorted);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetchJson<{ comparisons: ComparisonBlock[] }>(
      `/compare?geographies=${geoA},${geoB}&indicators=${COMPARED.join(',')}&period=${period}`
    )
      .then((data) => setComparisons(data.comparisons))
      .catch(() => setComparisons([]));
  }, [geoA, geoB, period]);

  const primary = comparisons?.[0]?.indicator;
  const primaryCode = primary?.code;

  useEffect(() => {
    if (!primaryCode) return;
    loadTrend(primaryCode, geoA).then(setTrendDataA);
    loadTrend(primaryCode, geoB).then(setTrendDataB);
  }, [primaryCode, geoA, geoB]);

  const nameFor = (code: string) =>
    municipalities.find((m) => m.code === code)?.name ?? code;

  const municipalityOptions = (current: string) => (
    <>
      {municipalities.length ? null : <option value={current}>{current}</option>}
      {municipalities.map((m) => (
        <option key={m.code} value={m.code}>
          {m.name}
        </option>
      ))}
    </>
  );

  return (
    <AppShell>
      <div className="min-h-0 w-full flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 p-4 md:p-8">
          <Card as="header" className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Compare</h2>
              <p className="mt-1 text-sm text-muted">Two municipalities side by side</p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="w-full text-xs text-muted sm:w-52">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: COLOR_A }} />
                  Municipality A
                </span>
                <select value={geoA} onChange={(e) => setGeoA(e.target.value)} className={SELECT_CLASS}>
                  {municipalityOptions(geoA)}
                </select>
              </label>
              <label className="w-full text-xs text-muted sm:w-52">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: COLOR_B }} />
                  Municipality B
                </span>
                <select value={geoB} onChange={(e) => setGeoB(e.target.value)} className={SELECT_CLASS}>
                  {municipalityOptions(geoB)}
                </select>
              </label>
              <label className="w-full text-xs text-muted sm:w-28">
                Period
                <select
                  value={periods.includes(period) ? period : periods[periods.length - 1]}
                  onChange={(e) => setPeriod(e.target.value)}
                  className={SELECT_CLASS}
                >
                  {periods.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </Card>

          {comparisons === null ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
              {COMPARED.map((code) => (
                <Card key={code} className="h-56 animate-pulse" />
              ))}
            </div>
          ) : comparisons.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {comparisons.map((block, i) => (
                <MetricComparison
                  key={block.indicator.code}
                  title={block.indicator.name}
                  unit={block.indicator.unit}
                  period={block.period}
                  // An odd last card fills the row instead of leaving a gap on medium screens.
                  className={
                    i === comparisons.length - 1 && comparisons.length % 2 === 1
                      ? 'sm:col-span-2 lg:col-span-1'
                      : undefined
                  }
                  entries={block.municipalities.map((m, j) => ({
                    name: m.name ?? nameFor(m.code),
                    value: m.value,
                    color: j === 0 ? COLOR_A : COLOR_B,
                  }))}
                />
              ))}
            </div>
          ) : (
            <Card className="text-sm text-muted">No comparison data available.</Card>
          )}

          {primary ? (
            <Card as="section">
              <h3 className="text-base font-semibold text-foreground">
                {primary.name} over time
              </h3>
              <p className="mb-2 text-xs text-muted">{primary.unit}</p>
              <CompareTrendChart
                series={[
                  { name: nameFor(geoA), data: trendDataA, color: COLOR_A },
                  { name: nameFor(geoB), data: trendDataB, color: COLOR_B },
                ]}
              />
            </Card>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}

function CompareFallback() {
  return (
    <AppShell>
      <div className="p-8 text-sm text-muted">Loading compare…</div>
    </AppShell>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<CompareFallback />}>
      <ComparePageInner />
    </Suspense>
  );
}
