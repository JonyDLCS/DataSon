'use client';

import { useCallback, useMemo, useState } from 'react';
import MapGL, { Layer, Source, type MapLayerMouseEvent } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { ChoroplethResponse } from '@/lib/api';
import { colorForValue } from '@/lib/palettes';

const BASE_STYLE =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

export type HoverInfo = {
  code: string;
  name: string;
  value: number | null;
  unit?: string;
} | null;

type Props = {
  boundaries: GeoJSON.FeatureCollection;
  choropleth: ChoroplethResponse | null;
  selectedCode?: string | null;
  onSelect?: (code: string | null) => void;
  onHover?: (info: HoverInfo) => void;
};

export function AtlasMap({
  boundaries,
  choropleth,
  selectedCode,
  onSelect,
  onHover,
}: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const valueByCode = useMemo(() => {
    const map = new Map<string, { value: number | null; name: string }>();
    choropleth?.geographies.forEach((g) =>
      map.set(g.code, { value: g.value, name: g.name })
    );
    return map;
  }, [choropleth]);

  const paintColor = useMemo(() => {
    const breaks = choropleth?.class_breaks ?? [0];
    const key = choropleth?.indicator.palette_key ?? 'population_density';
    const entries = [...valueByCode.entries()];
    if (!entries.length) return '#26374B';
    const matchExpr: unknown[] = ['match', ['get', 'code']];
    entries.forEach(([code, { value }]) => {
      matchExpr.push(code, colorForValue(value, breaks, key));
    });
    matchExpr.push('#26374B');
    return matchExpr;
  }, [choropleth, valueByCode]);

  const onClick = useCallback(
    (e: MapLayerMouseEvent) => {
      const f = e.features?.[0];
      const code = f?.properties?.code as string | undefined;
      onSelect?.(code ?? null);
    },
    [onSelect]
  );

  const handleHover = useCallback(
    (e: MapLayerMouseEvent) => {
      const f = e.features?.[0];
      const code = (f?.properties?.code as string) ?? null;
      setHover(code);
      if (!code) {
        onHover?.(null);
        return;
      }
      const row = choropleth?.geographies.find((g) => g.code === code);
      const name =
        (f?.properties?.name as string) ?? row?.name ?? code;
      onHover?.({
        code,
        name,
        value: row?.value ?? null,
        unit: choropleth?.indicator.unit,
      });
    },
    [choropleth, onHover]
  );

  const empty = boundaries.features.length === 0;
  // Remount GeoJSON source when geometries change (demo grid → real polygons).
  const boundariesKey = useMemo(() => {
    const sample = boundaries.features.slice(0, 3).map((f) => {
      const area = f.properties?.area_km2 ?? 0;
      const code = f.properties?.code ?? '';
      return `${code}:${area}`;
    });
    return `${boundaries.features.length}|${sample.join('|')}`;
  }, [boundaries]);

  if (empty) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 bg-obsidian p-6 text-center text-sm text-[#8FA3BC]">
        <p>No municipal boundaries loaded.</p>
        <p className="font-mono text-xs text-[#6B7D96]">
          Run: uv run atlas-data run boundaries --source-path data/raw/sonora_municipios.geojson
        </p>
      </div>
    );
  }

  return (
    <MapGL
      initialViewState={{ longitude: -110.7, latitude: 29.3, zoom: 5.8 }}
      mapStyle={BASE_STYLE}
      style={{ width: '100%', height: '100%' }}
      interactiveLayerIds={['muni-fill']}
      onClick={onClick}
      onMouseMove={handleHover}
    >
      <Source key={boundariesKey} id="municipalities" type="geojson" data={boundaries}>
        <Layer
          id="muni-fill"
          type="fill"
          paint={{
            'fill-color': (Array.isArray(paintColor) ? paintColor : '#26374B') as never,
            'fill-opacity': 0.78,
          }}
        />
        <Layer
          id="muni-line"
          type="line"
          paint={{
            'line-color': [
              'case',
              ['==', ['get', 'code'], selectedCode ?? ''],
              '#39BDEB',
              ['==', ['get', 'code'], hover ?? ''],
              '#E7AC53',
              '#26374B',
            ],
            'line-width': ['case', ['==', ['get', 'code'], selectedCode ?? ''], 2, 0.6],
          }}
        />
      </Source>
    </MapGL>
  );
}
