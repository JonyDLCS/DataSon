'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MapGL, { Layer, Source, type MapLayerMouseEvent, type MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { ChoroplethSeriesResponse } from '@/lib/api';
import { colorForValueScaled } from '@/lib/scales';
import type { AtlasViewMode } from '@/lib/useAtlasParams';
import { DeckExtrusionOverlay } from '@/components/maps/DeckExtrusionOverlay';
import { numericValuesForPeriod, valuesForPeriod } from '@/lib/atlas-data';
import { cn } from '@/lib/cn';
import { RotateCcw } from 'lucide-react';

const BASE_STYLE =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

const INITIAL_VIEW = { longitude: -110.7, latitude: 29.3, zoom: 5.8, pitch: 0, bearing: 0 };

export type HoverInfo = {
  code: string;
  name: string;
  value: number | null;
  unit?: string;
} | null;

type Props = {
  boundaries: GeoJSON.FeatureCollection;
  series: ChoroplethSeriesResponse | null;
  heightSeries?: ChoroplethSeriesResponse | null;
  period: string;
  viewMode: AtlasViewMode;
  selectedCode?: string | null;
  hoverCode?: string | null;
  flyToCode?: string | null;
  showData?: boolean;
  showBoundaries?: boolean;
  onSelect?: (code: string | null) => void;
  onHover?: (info: HoverInfo) => void;
  onHoverCode?: (code: string | null) => void;
};

export function AtlasMap({
  boundaries,
  series,
  heightSeries,
  period,
  viewMode,
  selectedCode,
  hoverCode,
  flyToCode,
  showData = true,
  showBoundaries = true,
  onSelect,
  onHover,
  onHoverCode,
}: Props) {
  const mapRef = useRef<MapRef>(null);
  const [localHover, setLocalHover] = useState<string | null>(null);
  const activeHover = hoverCode ?? localHover;

  const valueByCode = useMemo(() => valuesForPeriod(series ?? undefined, period), [series, period]);
  const heightByCode = useMemo(() => {
    const heightPeriod = period;
    const src = heightSeries ?? series;
    return valuesForPeriod(src ?? undefined, heightPeriod);
  }, [heightSeries, series, period]);

  const colorByCode = useMemo(() => {
    const m = new Map<string, number | null>();
    valueByCode.forEach((row, code) => m.set(code, row.value));
    return m;
  }, [valueByCode]);

  const heightValuesByCode = useMemo(() => {
    const m = new Map<string, number | null>();
    heightByCode.forEach((row, code) => m.set(code, row.value));
    return m;
  }, [heightByCode]);

  const breaks = useMemo(() => series?.class_breaks ?? [0], [series?.class_breaks]);
  const paletteKey = series?.indicator.palette_key ?? 'population_density';

  const paintColor = useMemo(() => {
    const entries = [...valueByCode.entries()];
    if (!entries.length) return '#26374B';
    const matchExpr: unknown[] = ['match', ['get', 'code']];
    entries.forEach(([code, { value }]) => {
      matchExpr.push(code, colorForValueScaled(value, breaks, paletteKey));
    });
    matchExpr.push('#26374B');
    return matchExpr;
  }, [valueByCode, breaks, paletteKey]);

  const useDeck = viewMode !== 'flat';
  const fillOpacity = useDeck ? 0.05 : 0.78;

  const onClick = useCallback(
    (e: MapLayerMouseEvent) => {
      if (useDeck) return;
      const f = e.features?.[0];
      const code = f?.properties?.code as string | undefined;
      onSelect?.(code ?? null);
    },
    [onSelect, useDeck]
  );

  const handleHover = useCallback(
    (e: MapLayerMouseEvent) => {
      if (useDeck) return;
      const f = e.features?.[0];
      const code = (f?.properties?.code as string) ?? null;
      setLocalHover((prev) => (prev === code ? prev : code));
      onHoverCode?.(code);
      if (!code) {
        onHover?.(null);
        return;
      }
      const row = valueByCode.get(code);
      const name = (f?.properties?.name as string) ?? row?.name ?? code;
      onHover?.({
        code,
        name,
        value: row?.value ?? null,
        unit: series?.indicator.unit,
      });
    },
    [useDeck, onHoverCode, onHover, valueByCode, series?.indicator.unit]
  );

  const handleDeckHover = useCallback(
    (code: string | null) => {
      setLocalHover((prev) => (prev === code ? prev : code));
      onHoverCode?.(code);
      if (!code) {
        onHover?.(null);
        return;
      }
      const row = valueByCode.get(code);
      onHover?.({
        code,
        name: row?.name ?? code,
        value: row?.value ?? null,
        unit: series?.indicator.unit,
      });
    },
    [onHoverCode, onHover, valueByCode, series?.indicator.unit]
  );

  const onMapLoad = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map || map.getSource('terrain-dem')) return;
    try {
      map.addSource('terrain-dem', {
        type: 'raster-dem',
        url: 'https://demotiles.maplibre.org/terrain-tiles/tiles.json',
        tileSize: 256,
      });
    } catch {
      /* source may exist */
    }
  }, []);

  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || !map.isStyleLoaded()) return;
    const terrainOn = viewMode === 'terrain';
    try {
      if (terrainOn && map.getSource('terrain-dem')) {
        map.setTerrain({ source: 'terrain-dem', exaggeration: 1.4 });
      } else {
        map.setTerrain(null);
      }
    } catch {
      /* ignore */
    }
    const pitch = viewMode === 'flat' ? 0 : viewMode === 'columns' ? 55 : 50;
    map.easeTo({ pitch, duration: 700 });
  }, [viewMode]);

  useEffect(() => {
    if (!flyToCode) return;
    const map = mapRef.current?.getMap();
    const feature = boundaries.features.find((f) => f.properties?.code === flyToCode);
    const centroid = feature?.properties?.centroid as { coordinates: [number, number] } | undefined;
    if (map && centroid?.coordinates) {
      map.flyTo({
        center: centroid.coordinates,
        zoom: 8.2,
        duration: 1200,
        essential: true,
      });
    }
  }, [flyToCode, boundaries.features]);

  const boundariesKey = useMemo(() => {
    return `${boundaries.features.length}|${viewMode}`;
  }, [boundaries.features.length, viewMode]);

  const resetView = () => {
    mapRef.current?.easeTo({ ...INITIAL_VIEW, duration: 800 });
  };

  const empty = boundaries.features.length === 0;
  if (empty) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 bg-obsidian p-6 text-center text-sm text-muted">
        <p>No municipal boundaries loaded.</p>
        <p className="font-mono text-xs text-muted-dim">
          Run: uv run atlas-data run boundaries --source-path data/raw/sonora_municipios.geojson
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <MapGL
        ref={mapRef}
        initialViewState={INITIAL_VIEW}
        mapStyle={BASE_STYLE}
        style={{ width: '100%', height: '100%' }}
        interactiveLayerIds={
          useDeck && showData
            ? undefined
            : [
                ...(showData ? ['muni-fill'] : []),
                ...(showBoundaries ? ['muni-line'] : []),
              ]
        }
        onClick={onClick}
        onMouseMove={handleHover}
        onLoad={onMapLoad}
        maxPitch={75}
        touchZoomRotate
      >
        <Source
          key={boundariesKey}
          id="municipalities"
          type="geojson"
          data={boundaries}
          promoteId="code"
        >
          <Layer
            id="muni-fill"
            type="fill"
            layout={{ visibility: showData && !useDeck ? 'visible' : 'none' }}
            paint={{
              'fill-color': (Array.isArray(paintColor) ? paintColor : '#26374B') as never,
              'fill-opacity': fillOpacity,
            }}
          />
          <Layer
            id="muni-line"
            type="line"
            layout={{ visibility: showBoundaries ? 'visible' : 'none' }}
            paint={{
              'line-color': [
                'case',
                ['==', ['get', 'code'], selectedCode ?? ''],
                '#39BDEB',
                ['==', ['get', 'code'], activeHover ?? ''],
                '#E7AC53',
                '#26374B',
              ],
              'line-width': [
                'case',
                ['==', ['get', 'code'], selectedCode ?? ''],
                2.5,
                ['==', ['get', 'code'], activeHover ?? ''],
                1.5,
                0.6,
              ],
            }}
          />
        </Source>
        {showData ? (
        <DeckExtrusionOverlay
          boundaries={boundaries}
          viewMode={viewMode}
          colorByCode={colorByCode}
          heightByCode={heightValuesByCode}
          breaks={breaks}
          paletteKey={paletteKey}
          selectedCode={selectedCode}
          hoverCode={activeHover}
          onSelect={onSelect}
          onHover={handleDeckHover}
        />
        ) : null}
      </MapGL>
      <button
        type="button"
        onClick={resetView}
        className={cn(
          'absolute bottom-4 right-4 z-10 flex items-center gap-1 rounded-md border border-border',
          'bg-panel/90 px-2 py-1.5 text-xs text-foreground backdrop-blur hover:border-cyan/50'
        )}
        aria-label="Reset map view"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset view
      </button>
    </div>
  );
}

/** Exported for charts linking */
export function periodValues(series: ChoroplethSeriesResponse | null, period: string) {
  return numericValuesForPeriod(series ?? undefined, period);
}