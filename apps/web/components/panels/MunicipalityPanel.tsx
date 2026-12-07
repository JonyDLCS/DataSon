'use client';

import { useQuery } from '@tanstack/react-query';
import { EChart } from '@/components/charts/EChart';
import { queryKeys } from '@/lib/atlas-data';
import { fetchJson } from '@/lib/api';
import { median } from '@/lib/scales';
import { motion, useReducedMotion } from 'framer-motion';
import type { ChoroplethSeriesResponse } from '@/lib/api';
import { numericValuesForPeriod } from '@/lib/atlas-data';

type Props = {
  geographyCode: string | null;
  geographyName?: string | null;
  series: ChoroplethSeriesResponse | null;
  period: string;
  hoverCode?: string | null;
};

function statusLabel(status: string | null | undefined) {
  if (!status || status === 'observed') return null;
  if (status === 'estimated') return 'Demo estimate';
  if (status === 'derived') return 'Derived';
  return status;
}

export function MunicipalityPanel({
  geographyCode,
  geographyName,
  series,
  period,
}: Props) {
  const reduceMotion = useReducedMotion();

  const { data: obs } = useQuery({
    queryKey: queryKeys.observations(series?.indicator.code ?? '', geographyCode ?? ''),
    queryFn: () =>
      fetchJson<{ series: Array<{ period_start: string; value: number | null }> }>(
        `/observations?indicator=${series?.indicator.code}&geography=${geographyCode}`
      ),
    enabled: Boolean(geographyCode && series?.indicator.code),
  });

  const cell = geographyCode
    ? series?.geographies.find((g) => g.code === geographyCode)
    : undefined;
  const periodCell = cell?.values[period];
  const choroplethValue = periodCell?.value;
  const unit = series?.indicator.unit;
  const rank = periodCell?.rank;
  const valueStatus = periodCell?.status;

  const stateValues = numericValuesForPeriod(series ?? undefined, period);
  const stateMed = median(stateValues);

  if (!geographyCode) {
    return (
      <div className="rounded-lg border border-border bg-panel p-4 text-sm text-muted">
        Select a municipality on the map to inspect statistics and trends.
      </div>
    );
  }

  const seriesPoints = obs?.series ?? [];
  const chartOption = {
    backgroundColor: 'transparent',
    grid: { left: 40, right: 12, top: 24, bottom: 28 },
    xAxis: {
      type: 'category',
      data: seriesPoints.map((s) => s.period_start.slice(0, 4)),
      axisLabel: { color: '#8FA3BC', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#8FA3BC', fontSize: 10 },
      splitLine: { lineStyle: { color: '#26374B' } },
    },
    series: [
      {
        type: 'line',
        data: seriesPoints.map((s) => s.value),
        smooth: true,
        lineStyle: { color: '#39BDEB' },
        itemStyle: { color: '#39BDEB' },
        markLine:
          stateMed != null
            ? {
                silent: true,
                symbol: 'none',
                data: [{ yAxis: stateMed, name: 'State median' }],
                lineStyle: { color: '#E7AC53', type: 'dashed' },
                label: { color: '#E7AC53', fontSize: 9, formatter: 'Median' },
              }
            : undefined,
      },
    ],
  };

  return (
    <motion.div
      layout={!reduceMotion}
      className="rounded-lg border border-border bg-panel p-4"
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <p className="text-xs uppercase tracking-wider text-muted">
        {geographyName ?? geographyCode}
      </p>
      {geographyName ? (
        <p className="font-mono text-[10px] text-muted-dim">{geographyCode}</p>
      ) : null}
      {statusLabel(valueStatus) ? (
        <p className="mt-1 text-[10px] text-amber">{statusLabel(valueStatus)}</p>
      ) : null}
      <p className="font-mono text-2xl text-white">
        {choroplethValue?.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? '—'}
        {unit ? <span className="ml-1 text-sm text-muted">{unit}</span> : null}
      </p>
      {rank ? <p className="text-xs text-amber">Rank {rank} statewide</p> : null}
      <div className="mt-3 h-40">
        <EChart option={chartOption} />
      </div>
    </motion.div>
  );
}