'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import MapGL, {
  AttributionControl, Layer, Source, type MapLayerMouseEvent, type MapRef,
} from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { ChoroplethSeriesResponse } from '@/lib/api';
import { colorForValueScaled, HEIGHT_TRANSITION_MS, heightScale } from '@/lib/scales';
import type { AtlasViewMode } from '@/lib/useAtlasParams';
import { DeckExtrusionOverlay } from '@/components/maps/DeckExtrusionOverlay';
import { numericValuesForPeriod, valuesForPeriod } from '@/lib/atlas-data';
import { useResolvedTheme } from '@/lib/useResolvedTheme';
import { mapHoverStroke, mapSelectionStroke, noDataFill } from '@/lib/theme-colors';

const BASE_STYLE_LIGHT = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
const BASE_STYLE_DARK = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

const INITIAL_VIEW = { longitude: -110.7, latitude: 29.3, zoom: 5.8, pitch: 0, bearing: 0 };
const MUNICIPALITIES_SOURCE = 'municipalities';

export type HoverInfo = {
  code: string;
  name: string;
  value: number | null;
  unit?: string;
} | null;

type Props = {
  boundaries: GeoJSON.FeatureCollection;
  series: ChoroplethSeriesResponse | null;
  heightSeries: ChoroplethSeriesResponse | null;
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
  resetRef?: React.MutableRefObject<(() => void) | null>;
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
  resetRef,
}: Props) {
  const theme = useResolvedTheme();
  const reduceMotion = useReducedMotion();
  const mapRef = useRef<MapRef>(null);
  const renderedHeights = useRef(new Map<string, number>());
  const paintedSource = useRef<unknown>(null);
  const [styleLoaded, setStyleLoaded] = useState(false);
  const [localHover, setLocalHover] = useState<string | null>(null);
  const activeHover = hoverCode ?? localHover;

  const mapStyle = theme === 'dark' ? BASE_STYLE_DARK : BASE_STYLE_LIGHT;
  const ndFill = noDataFill(theme);
  const selectionStroke = mapSelectionStroke();
  const hoverStroke = mapHoverStroke(theme);

  const valueByCode = useMemo(() => valuesForPeriod(series ?? undefined, period), [series, period]);
  const heightByCode = useMemo(() => {
    return valuesForPeriod(heightSeries ?? undefined, period);
  }, [heightSeries, period]);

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

  const extrusionHeights = useMemo(() => {
    let max = 0;
    heightValuesByCode.forEach((value) => {
      if (value != null && value > max) max = value;
    });
    return new Map(
      Array.from(heightValuesByCode, ([code, value]) => [code, Math.max(0, heightScale(value, max))])
    );
  }, [heightValuesByCode]);

  const paintHeights = useCallback((force = false) => {
    const map = mapRef.current?.getMap();
    const source = map?.getSource(MUNICIPALITIES_SOURCE);
    if (!map || !source || (!force && source === paintedSource.current)) return;
    paintedSource.current = source;
    renderedHeights.current.forEach((height, id) => {
      map.setFeatureState({ source: MUNICIPALITIES_SOURCE, id }, { height });
    });
  }, []);

  useEffect(() => {
    const previous = renderedHeights.current;
    const codes = new Set([...previous.keys(), ...extrusionHeights.keys()]);
    const changes = Array.from(codes).flatMap((code) => {
      const from = previous.get(code) ?? 0;
      const to = extrusionHeights.get(code) ?? 0;
      return from === to ? [] : [{ code, from, to }];
    });

    if (!changes.length) return;
    if (reduceMotion || viewMode !== 'extruded') {
      changes.forEach(({ code, to }) => previous.set(code, to));
      paintHeights(true);
      return;
    }

    // MapLibre skips paint transitions for data-driven properties.
    const start = performance.now();
    let frame: number;
    const animate = (now: number) => {
      const progress = Math.min(1, (now - start) / HEIGHT_TRANSITION_MS);
      const eased = progress * progress * (3 - 2 * progress);
      changes.forEach(({ code, from, to }) => previous.set(code, from + (to - from) * eased));
      paintHeights(true);
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [extrusionHeights, paintHeights, reduceMotion, viewMode]);

  const paintColor = useMemo(() => {
    const entries = [...valueByCode.entries()];
    if (!entries.length) return ndFill;
    const matchExpr: unknown[] = ['match', ['get', 'code']];
    entries.forEach(([code, { value }]) => {
      matchExpr.push(code, colorForValueScaled(value, breaks, paletteKey, theme));
    });
    matchExpr.push(ndFill);
    return matchExpr;
  }, [valueByCode, breaks, paletteKey, theme, ndFill]);

  const useDeck = viewMode === 'columns';
  const showGroundOutlines = showBoundaries && viewMode === 'flat';
  const extrusionColor = [
    'case',
    ['==', ['get', 'code'], selectedCode ?? ''], selectionStroke,
    ['==', ['get', 'code'], activeHover ?? ''], hoverStroke,
    paintColor,
  ];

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

  const applyViewMode = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map || !map.isStyleLoaded()) return;
    const pitch = viewMode === 'flat' ? 0 : viewMode === 'columns' ? 55 : 50;
    map.easeTo({ pitch, duration: 700 });
  }, [viewMode]);

  const onMapLoad = useCallback(() => {
    setStyleLoaded(true);
    applyViewMode();
  }, [applyViewMode]);

  useEffect(() => {
    if (!styleLoaded) return;
    applyViewMode();
  }, [styleLoaded, applyViewMode]);

  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    const once = () => {
      setStyleLoaded(true);
      applyViewMode();
    };
    if (map.isStyleLoaded()) once();
    else map.once('styledata', once);
  }, [mapStyle, applyViewMode]);

  useEffect(() => {
    if (!flyToCode || !styleLoaded) return;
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
  }, [flyToCode, boundaries.features, styleLoaded]);

  const boundariesKey = useMemo(() => {
    return `${boundaries.features.length}|${viewMode}|${theme}`;
  }, [boundaries.features.length, viewMode, theme]);

  useEffect(() => {
    if (!resetRef) return;
    resetRef.current = () => {
      mapRef.current?.easeTo({ ...INITIAL_VIEW, duration: 800 });
    };
    return () => {
      resetRef.current = null;
    };
  }, [resetRef]);

  return (
    <div
      className="relative h-full w-full"
      data-map-mode={viewMode}
      data-map-period={period}
      data-map-indicator={series?.indicator.code}
      data-map-height-indicator={viewMode === 'flat' ? undefined : heightSeries?.indicator.code}
    >
      <MapGL
        ref={mapRef}
        initialViewState={INITIAL_VIEW}
        mapStyle={mapStyle}
        attributionControl={false}
        style={{ width: '100%', height: '100%' }}
        interactiveLayerIds={
          useDeck && showData
            ? undefined
            : [
                ...(showData && viewMode === 'flat' ? ['muni-fill'] : []),
                ...(showData && viewMode === 'extruded' ? ['muni-extrusion'] : []),
                ...(showGroundOutlines ? ['muni-line'] : []),
              ]
        }
        onClick={onClick}
        onMouseMove={handleHover}
        onLoad={onMapLoad}
        onSourceData={(event) => {
          if (event.sourceId === MUNICIPALITIES_SOURCE) paintHeights();
        }}
        maxPitch={75}
        touchZoomRotate
      >
        <AttributionControl position="bottom-right" compact={false} customAttribution="" />
        <Source
          key={boundariesKey}
          id={MUNICIPALITIES_SOURCE}
          type="geojson"
          data={boundaries}
          promoteId="code"
        >
          <Layer
            id="muni-fill"
            type="fill"
            layout={{ visibility: showData && viewMode === 'flat' ? 'visible' : 'none' }}
            paint={{
              'fill-color': (Array.isArray(paintColor) ? paintColor : ndFill) as never,
              'fill-opacity': 0.78,
            }}
          />
          <Layer
            id="muni-extrusion"
            type="fill-extrusion"
            layout={{ visibility: showData && viewMode === 'extruded' ? 'visible' : 'none' }}
            paint={{
              'fill-extrusion-color': extrusionColor as never,
              'fill-extrusion-height': ['number', ['feature-state', 'height'], 0],
              'fill-extrusion-base': 0,
              'fill-extrusion-opacity': 1,
            }}
          />
          <Layer
            id="muni-line"
            type="line"
            layout={{ visibility: showGroundOutlines ? 'visible' : 'none' }}
            paint={{
              'line-color': [
                'case',
                ['==', ['get', 'code'], selectedCode ?? ''],
                selectionStroke,
                ['==', ['get', 'code'], activeHover ?? ''],
                hoverStroke,
                theme === 'dark' ? '#48484A' : '#C7C7CC',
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
            hoverCode={hoverCode}
            onSelect={onSelect}
            onHover={handleDeckHover}
          />
        ) : null}
      </MapGL>
    </div>
  );
}

/** Exported for charts linking */
export function periodValues(series: ChoroplethSeriesResponse | null, period: string) {
  return numericValuesForPeriod(series ?? undefined, period);
}
