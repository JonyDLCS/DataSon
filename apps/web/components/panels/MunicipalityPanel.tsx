'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { fetchJson } from '@/lib/api';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

type Props = {
  geographyCode: string | null;
  geographyName?: string | null;
  indicator: string;
  choroplethValue?: number | null;
  unit?: string;
  rank?: number | null;
  valueStatus?: string | null;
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
  indicator,
  choroplethValue,
  unit,
  rank,
  valueStatus,
}: Props) {
  const [series, setSeries] = useState<Array<{ period_start: string; value: number | null }>>([]);

  useEffect(() => {
    if (!geographyCode) {
      setSeries([]);
      return;
    }
    fetchJson<{ series: typeof series }>(
      `/observations?indicator=${indicator}&geography=${geographyCode}`
    )
      .then((data) => setSeries(data.series))
      .catch(() => setSeries([]));
  }, [geographyCode, indicator]);

  if (!geographyCode) {
    return (
      <div className="rounded-lg border border-border bg-panel p-4 text-sm text-[#8FA3BC]">
        Select a municipality on the map to inspect statistics and trends.
      </div>
    );
  }

  const chartOption = {
    backgroundColor: 'transparent',
    grid: { left: 40, right: 12, top: 24, bottom: 28 },
    xAxis: {
      type: 'category',
      data: series.map((s) => s.period_start.slice(0, 4)),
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
        data: series.map((s) => s.value),
        smooth: true,
        lineStyle: { color: '#39BDEB' },
        itemStyle: { color: '#39BDEB' },
      },
    ],
  };

  return (
    <div className="rounded-lg border border-border bg-panel p-4">
      <p className="text-xs uppercase tracking-wider text-[#8FA3BC]">
        {geographyName ?? geographyCode}
      </p>
      {geographyName ? (
        <p className="font-mono text-[10px] text-[#6B7D96]">{geographyCode}</p>
      ) : null}
      {statusLabel(valueStatus) ? (
        <p className="mt-1 text-[10px] text-amber">{statusLabel(valueStatus)}</p>
      ) : null}
      <p className="font-mono text-2xl text-white">
        {choroplethValue?.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? '—'}
        {unit ? <span className="ml-1 text-sm text-[#8FA3BC]">{unit}</span> : null}
      </p>
      {rank ? <p className="text-xs text-amber">Rank {rank} statewide</p> : null}
      <div className="mt-3 h-40">
        <ReactECharts option={chartOption} style={{ height: '100%', width: '100%' }} />
      </div>
    </div>
  );
}
