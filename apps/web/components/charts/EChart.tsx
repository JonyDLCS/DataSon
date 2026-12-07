'use client';

import * as echarts from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
  MarkLineComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { useEffect, useRef } from 'react';
import type { EChartsCoreOption } from 'echarts/core';

echarts.use([
  BarChart,
  LineChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  MarkLineComponent,
  CanvasRenderer,
]);

type Props = {
  option: EChartsCoreOption;
  className?: string;
  onEvents?: Record<string, (params: unknown) => void>;
};

export function EChart({ option, className, onEvents }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const inst = echarts.init(ref.current, undefined, { renderer: 'canvas' });
    chartRef.current = inst;
    const ro = new ResizeObserver(() => inst.resize());
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      inst.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setOption(option, { notMerge: true });
  }, [option]);

  useEffect(() => {
    const inst = chartRef.current;
    if (!inst || !onEvents) return;
    Object.entries(onEvents).forEach(([ev, fn]) => inst.on(ev, fn));
    return () => {
      Object.keys(onEvents).forEach((ev) => inst.off(ev));
    };
  }, [onEvents, option]);

  return <div ref={ref} className={className} style={{ width: '100%', height: '100%' }} />;
}