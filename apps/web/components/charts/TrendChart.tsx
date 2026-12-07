'use client';

import { EChart } from '@/components/charts/EChart';

type Point = { label: string; value: number | null };

export function TrendChart({
  data,
  unit,
  seriesLabel,
}: {
  data: Point[];
  unit?: string;
  seriesLabel?: string;
}) {
  const option = {
    backgroundColor: 'transparent',
    grid: { left: 48, right: 16, top: 24, bottom: 32 },
    tooltip: { trigger: 'axis' },
    legend: seriesLabel ? { textStyle: { color: '#8FA3BC' } } : undefined,
    xAxis: {
      type: 'category',
      data: data.map((d) => d.label),
      axisLabel: { color: '#8FA3BC' },
    },
    yAxis: {
      type: 'value',
      name: unit,
      axisLabel: { color: '#8FA3BC' },
      splitLine: { lineStyle: { color: '#26374B' } },
    },
    series: [
      {
        name: seriesLabel,
        type: 'line',
        data: data.map((d) => d.value),
        smooth: true,
        lineStyle: { color: '#4779FF' },
      },
    ],
  };
  return <EChart option={option} className="h-60" />;
}