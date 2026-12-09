'use client';

import { useMemo } from 'react';
import { EChart } from '@/components/charts/EChart';
import { histogramBins } from '@/lib/scales';
import { numericValuesForPeriod } from '@/lib/atlas-data';
import type { ChoroplethSeriesResponse } from '@/lib/api';
import { useChartTheme } from '@/lib/chart-theme';

type Props = {
  series: ChoroplethSeriesResponse;
  period: string;
  highlightCode?: string | null;
};

export function DistributionChart({ series, period, highlightCode }: Props) {
  const ct = useChartTheme();
  const values = numericValuesForPeriod(series, period);
  const highlightValue =
    highlightCode != null
      ? series.geographies.find((g) => g.code === highlightCode)?.values[period]?.value ?? null
      : null;

  const option = useMemo(() => {
    const bins = histogramBins(values, 10);
    return {
      backgroundColor: 'transparent',
      grid: { left: 40, right: 12, top: 16, bottom: 28 },
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: bins.map((b) => `${b.min.toFixed(1)}`),
        axisLabel: { color: ct.axis, fontSize: 9, rotate: 35 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: ct.axis, fontSize: 10 },
        splitLine: { lineStyle: { color: ct.grid } },
      },
      series: [
        {
          type: 'bar',
          data: bins.map((b) => {
            const inBin =
              highlightValue != null && highlightValue >= b.min && highlightValue <= b.max;
            return {
              value: b.count,
              itemStyle: {
                color: inBin ? ct.seriesPrimary : ct.seriesMuted,
                opacity: inBin ? 1 : 0.65,
              },
            };
          }),
          barMaxWidth: 28,
        },
      ],
    };
  }, [values, highlightValue, ct]);

  return <EChart className="h-36" option={option} />;
}