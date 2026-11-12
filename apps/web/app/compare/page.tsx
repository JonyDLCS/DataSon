'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { AppShell } from '@/components/layout/AppShell';
import { fetchJson, type MunicipalityRef } from '@/lib/api';
import { MetricComparison } from '@/components/dashboard/MetricComparison';

const TrendChart = dynamic(
  () => import('@/components/charts/TrendChart').then((m) => m.TrendChart),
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

export default function ComparePage() {
  const [municipalities, setMunicipalities] = useState<MunicipalityRef[]>([]);
  const [geoA, setGeoA] = useState('26030');
  const [geoB, setGeoB] = useState('26018');
  const [period, setPeriod] = useState('2020');
  const [comparisons, setComparisons] = useState<ComparisonBlock[]>([]);
  const [trendDataA, setTrendDataA] = useState<
    Array<{ label: string; value: number | null }>
  >([]);
  const [trendDataB, setTrendDataB] = useState<
    Array<{ label: string; value: number | null }>
  >([]);

  useEffect(() => {
    fetchJson<MunicipalityRef[]>('/geographies?type=municipality')
      .then(setMunicipalities)
      .catch(() => setMunicipalities([]));
  }, []);

  useEffect(() => {
    const indicators = 'population_total,population_density,population_growth_rate';
    fetchJson<{ comparisons: ComparisonBlock[] }>(
      `/compare?geographies=${geoA},${geoB}&indicators=${indicators}&period=${period}`
    )
      .then((data) => setComparisons(data.comparisons))
      .catch(() => setComparisons([]));
  }, [geoA, geoB, period]);

  const primary = comparisons[0]?.indicator;

  useEffect(() => {
    if (!primary) return;
    fetchJson<{ series: Array<{ period_start: string; value: number | null }> }>(
      `/observations?indicator=${primary.code}&geography=${geoA}`
    ).then((d) =>
      setTrendDataA(d.series.map((s) => ({ label: s.period_start.slice(0, 4), value: s.value })))
    );
    fetchJson<{ series: Array<{ period_start: string; value: number | null }> }>(
      `/observations?indicator=${primary.code}&geography=${geoB}`
    ).then((d) =>
      setTrendDataB(d.series.map((s) => ({ label: s.period_start.slice(0, 4), value: s.value })))
    );
  }, [primary, geoA, geoB]);

  const nameFor = (code: string) =>
    municipalities.find((m) => m.code === code)?.name ?? code;

  return (
    <AppShell>
      <div className="p-8 max-w-4xl">
        <h2 className="font-heading text-2xl font-semibold">Compare</h2>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-xs text-[#8FA3BC]">
            Municipality A
            <select
              value={geoA}
              onChange={(e) => setGeoA(e.target.value)}
              className="mt-1 block w-48 rounded border border-border bg-elevated px-2 py-1 text-sm"
            >
              {municipalities.length ? null : <option value={geoA}>{geoA}</option>}
              {municipalities.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-[#8FA3BC]">
            Municipality B
            <select
              value={geoB}
              onChange={(e) => setGeoB(e.target.value)}
              className="mt-1 block w-48 rounded border border-border bg-elevated px-2 py-1 text-sm"
            >
              {municipalities.length ? null : <option value={geoB}>{geoB}</option>}
              {municipalities.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-[#8FA3BC]">
            Period
            <input
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="mt-1 block w-24 rounded border border-border bg-elevated px-2 py-1 font-mono text-sm"
            />
          </label>
        </div>

        {comparisons.map((block) => (
          <section key={block.indicator.code} className="mt-8">
            <h3 className="font-heading text-lg">
              {block.indicator.name}{' '}
              <span className="text-sm font-normal text-[#8FA3BC]">({block.period})</span>
            </h3>
            <MetricComparison
              rows={block.municipalities.map((m) => ({
                name: m.name ?? nameFor(m.code),
                value: m.value,
                unit: block.indicator.unit,
              }))}
            />
          </section>
        ))}

        {primary ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs text-[#8FA3BC]">
                Trend — {nameFor(geoA)} ({primary.unit})
              </p>
              <TrendChart data={trendDataA} unit={primary.unit} />
            </div>
            <div>
              <p className="mb-2 text-xs text-[#8FA3BC]">
                Trend — {nameFor(geoB)} ({primary.unit})
              </p>
              <TrendChart data={trendDataB} unit={primary.unit} />
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
