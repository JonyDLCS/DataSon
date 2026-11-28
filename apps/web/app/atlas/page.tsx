import { Suspense } from 'react';
import { AtlasExplorer } from '@/components/atlas/AtlasExplorer';
import type { IndicatorSummary } from '@/lib/api';

export const dynamic = 'force-dynamic';

async function getBootstrap() {
  const emptyFc: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
  try {
    const base = process.env.API_URL || 'http://127.0.0.1:5000';
    const [indicatorsRes, boundariesRes] = await Promise.all([
      fetch(`${base}/api/v1/indicators`, { cache: 'no-store' }),
      fetch(`${base}/api/v1/geographies/boundaries?type=municipality&edition=2024`, {
        cache: 'no-store',
      }),
    ]);
    const indicators: IndicatorSummary[] = indicatorsRes.ok
      ? await indicatorsRes.json()
      : [
          {
            code: 'population_density',
            name: 'Population density',
            domain: 'population',
            unit: 'people/km2',
            available_periods: ['2000', '2010', '2020'],
          },
        ];
    const boundaries: GeoJSON.FeatureCollection = boundariesRes.ok
      ? await boundariesRes.json()
      : emptyFc;
    return { indicators, boundaries };
  } catch {
    return {
      indicators: [
        {
          code: 'population_density',
          name: 'Population density',
          domain: 'population',
          unit: 'people/km2',
          available_periods: ['2000', '2010', '2020'],
        },
      ] as IndicatorSummary[],
      boundaries: emptyFc,
    };
  }
}

export default async function AtlasPage() {
  const { indicators, boundaries } = await getBootstrap();
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#8FA3BC]">Loading Atlas…</div>}>
      <AtlasExplorer initialIndicators={indicators} initialBoundaries={boundaries} />
    </Suspense>
  );
}
