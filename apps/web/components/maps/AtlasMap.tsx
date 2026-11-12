'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import MapGL, { Layer, Source, type MapLayerMouseEvent } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { ChoroplethResponse } from '@/lib/api';
import { colorForValue } from '@/lib/palettes';

const BASE_STYLE =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

type Props = {
  boundaries: GeoJSON.FeatureCollection;
  choropleth: ChoroplethResponse | null;
  selectedCode?: string | null;
  onSelect?: (code: string | null) => void;
};

export function AtlasMap({ boundaries, choropleth, selectedCode, onSelect }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const valueByCode = useMemo(() => {
    const map = new Map<string, number | null>();
    choropleth?.geographies.forEach((g) => map.set(g.code, g.value));
    return map;
  }, [choropleth]);

  const paintColor = useMemo(() => {
    const breaks = choropleth?.class_breaks ?? [0];
    const key = choropleth?.indicator.palette_key ?? 'population_density';
    const entries = [...valueByCode.entries()];
    if (!entries.length) return '#26374B';
    const matchExpr: unknown[] = ['match', ['get', 'code']];
    entries.forEach(([code, val]) => {
      matchExpr.push(code, colorForValue(val, breaks, key));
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

  useEffect(() => {
    // deck.gl extrusion hook reserved for geo-advanced milestone
  }, []);

  return (
    <MapGL
      initialViewState={{ longitude: -110.7, latitude: 29.3, zoom: 5.8 }}
      mapStyle={BASE_STYLE}
      style={{ width: '100%', height: '100%' }}
      interactiveLayerIds={['muni-fill']}
      onClick={onClick}
      onMouseMove={(e) => setHover((e.features?.[0]?.properties?.code as string) ?? null)}
    >
      <Source id="municipalities" type="geojson" data={boundaries}>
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
