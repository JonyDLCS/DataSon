'use client';

import dynamic from 'next/dynamic';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

type Point = { label: string; value: number | null };

export function TrendChart({ data, unit }: { data: Point[]; unit?: string }) {
  const option = {
    backgroundColor: 'transparent',
    grid: { left: 48, right: 16, top: 24, bottom: 32 },
    tooltip: { trigger: 'axis' },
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
        type: 'line',
        data: data.map((d) => d.value),
        smooth: true,
        lineStyle: { color: '#4779FF' },
      },
    ],
  };
  return <ReactECharts option={option} style={{ height: 240, width: '100%' }} />;
}
