'use client';

import { useMemo } from 'react';
import { EChart } from '@/components/charts/EChart';
import { useChartTheme } from '@/lib/chart-theme';

type Series = { name: string; data: Array<{ label: string; value: number | null }>; color: string };

export function CompareTrendChart({ series, unit }: { series: Series[]; unit?: string }) {
  const ct = useChartTheme();

  const option = useMemo(
    () => {
      const labels = series[0]?.data.map((d) => d.label) ?? [];
      return {
      backgroundColor: 'transparent',
      grid: { left: 4, right: 16, top: 40, bottom: 8, containLabel: true },
      tooltip: { trigger: 'axis' },
      legend: { data: series.map((s) => s.name), textStyle: { color: ct.legend } },
      xAxis: { type: 'category', data: labels, axisLabel: { color: ct.axis } },
      yAxis: {
        type: 'value',
        name: unit,
        nameGap: 18,
        nameTextStyle: { color: ct.axis },
        splitNumber: 5,
        axisLabel: { color: ct.axis, hideOverlap: true },
        splitLine: { lineStyle: { color: ct.grid } },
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
    },
    [series, unit, ct]
  );

  return (
    <div className="h-80 w-full min-w-0">
      <EChart option={option} />
    </div>
  );
}