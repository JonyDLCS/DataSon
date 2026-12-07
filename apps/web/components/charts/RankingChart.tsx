'use client';

import { useMemo } from 'react';
import { EChart } from '@/components/charts/EChart';
import { colorForValueScaled } from '@/lib/scales';
import type { ChoroplethSeriesResponse } from '@/lib/api';

type Props = {
  series: ChoroplethSeriesResponse;
  period: string;
  selectedCode?: string | null;
  hoverCode?: string | null;
  onHoverCode?: (code: string | null) => void;
  onSelectCode?: (code: string) => void;
  maxBars?: number;
};

export function RankingChart({
  series,
  period,
  selectedCode,
  hoverCode,
  onHoverCode,
  onSelectCode,
  maxBars = 72,
}: Props) {
  const rows = useMemo(() => {
    return series.geographies
      .map((g) => ({
        code: g.code,
        name: g.name,
        value: g.values[period]?.value ?? null,
      }))
      .filter((r) => r.value != null)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
      .slice(0, maxBars);
  }, [series, period, maxBars]);

  const option = useMemo(() => {
    const breaks = series.class_breaks;
    const paletteKey = series.indicator.palette_key;
    return {
      backgroundColor: 'transparent',
      grid: { left: 8, right: 48, top: 8, bottom: 8, containLabel: true },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'value', axisLabel: { color: '#8FA3BC', fontSize: 10 }, splitLine: { show: false } },
      yAxis: {
        type: 'category',
        data: rows.map((r) => r.name),
        inverse: true,
        axisLabel: { color: '#A8B5C7', fontSize: 10, width: 72, overflow: 'truncate' },
      },
      series: [
        {
          type: 'bar',
          data: rows.map((r) => ({
            value: r.value,
            itemStyle: {
              color: colorForValueScaled(r.value, breaks, paletteKey),
              opacity:
                selectedCode && selectedCode !== r.code
                  ? hoverCode && hoverCode !== r.code
                    ? 0.35
                    : 0.65
                  : 1,
              borderColor: r.code === selectedCode || r.code === hoverCode ? '#39BDEB' : undefined,
              borderWidth: r.code === selectedCode || r.code === hoverCode ? 1 : 0,
            },
          })),
          barMaxWidth: 14,
        },
      ],
    };
  }, [rows, series, selectedCode, hoverCode]);

  return (
    <EChart
      className="h-64 min-h-[12rem]"
      option={option}
      onEvents={{
        mouseover: (p: unknown) => {
          const params = p as { dataIndex?: number };
          const row = rows[params.dataIndex ?? -1];
          if (row) onHoverCode?.(row.code);
        },
        mouseout: () => onHoverCode?.(null),
        click: (p: unknown) => {
          const params = p as { dataIndex?: number };
          const row = rows[params.dataIndex ?? -1];
          if (row) onSelectCode?.(row.code);
        },
      }}
    />
  );
}