'use client';

import { EChart } from '@/components/charts/EChart';

type Series = { name: string; data: Array<{ label: string; value: number | null }>; color: string };

export function CompareTrendChart({ series, unit }: { series: Series[]; unit?: string }) {
  const labels = series[0]?.data.map((d) => d.label) ?? [];
  const option = {
    backgroundColor: 'transparent',
    grid: { left: 4, right: 16, top: 40, bottom: 8, containLabel: true },
    tooltip: { trigger: 'axis' },
    legend: { data: series.map((s) => s.name), textStyle: { color: '#8FA3BC' } },
    xAxis: { type: 'category', data: labels, axisLabel: { color: '#8FA3BC' } },
    yAxis: {
      type: 'value',
      name: unit,
      nameGap: 18,
      nameTextStyle: { color: '#8FA3BC' },
      splitNumber: 5,
      axisLabel: { color: '#8FA3BC', hideOverlap: true },
      splitLine: { lineStyle: { color: '#26374B' } },
    },
    series: series.map((s) => ({
      name: s.name,
      type: 'line',
      smooth: true,
      data: s.data.map((d) => d.value),
      lineStyle: { color: s.color },
      itemStyle: { color: s.color },
    })),
  };
  return (
    <div className="h-80 w-full min-w-0">
      <EChart option={option} />
    </div>
  );
}