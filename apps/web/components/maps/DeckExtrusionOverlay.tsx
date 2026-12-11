'use client';

import { useMap } from 'react-map-gl/maplibre';
import { MapboxOverlay } from '@deck.gl/mapbox';
import { ColumnLayer } from '@deck.gl/layers';
import type { Layer } from '@deck.gl/core';
import { useEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { IControl } from 'maplibre-gl';
import type { AtlasViewMode } from '@/lib/useAtlasParams';
import { HEIGHT_TRANSITION_MS, heightScale, rgbaForValue } from '@/lib/scales';
import { useResolvedTheme } from '@/lib/useResolvedTheme';
import { PALETTE } from '@/lib/theme-colors';

export type DeckOverlayProps = {
  boundaries: GeoJSON.FeatureCollection;
  viewMode: AtlasViewMode;
  colorByCode: Map<string, number | null>;
  heightByCode: Map<string, number | null>;
  breaks: number[];
  paletteKey: string;
  selectedCode?: string | null;
  hoverCode?: string | null;
  onSelect?: (code: string | null) => void;
  onHover?: (code: string | null) => void;
};

function DeckGLOverlay({ layers }: { layers: Layer[] }) {
  const { current: map } = useMap();
  const overlayRef = useRef<MapboxOverlay | null>(null);

  useEffect(() => {
    if (!map) return;
    const overlay = new MapboxOverlay({ interleaved: true });
    overlayRef.current = overlay;
    map.addControl(overlay as unknown as IControl);
    return () => {
      map.removeControl(overlay as unknown as IControl);
      overlayRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    overlayRef.current?.setProps({ layers });
  }, [layers]);

  return null;
}

function columnData(
  boundaries: GeoJSON.FeatureCollection,
  colorByCode: Map<string, number | null>,
  heightByCode: Map<string, number | null>
) {
  return boundaries.features
    .map((f) => {
      const code = String(f.properties?.code ?? '');
      const centroid = f.properties?.centroid as { coordinates: [number, number] } | undefined;
      if (!centroid?.coordinates) return null;
      return {
        code,
        name: String(f.properties?.name ?? code),
        position: centroid.coordinates,
        colorValue: colorByCode.get(code) ?? null,
        heightValue: heightByCode.get(code) ?? null,
      };
    })
    .filter(Boolean) as Array<{
    code: string;
    name: string;
    position: [number, number];
    colorValue: number | null;
    heightValue: number | null;
  }>;
}

function hexToRgba(hex: string, alpha: number): [number, number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha];
}

export function DeckExtrusionOverlay(props: DeckOverlayProps) {
  const {
    boundaries,
    viewMode,
    colorByCode,
    heightByCode,
    breaks,
    paletteKey,
    selectedCode,
    hoverCode,
    onSelect,
    onHover,
  } = props;

  const theme = useResolvedTheme();
  const reduceMotion = useReducedMotion();
  const highlightRgb = useMemo(() => hexToRgba(PALETTE.periwinkle, 120), []);

  const maxHeight = useMemo(() => {
    let m = 0;
    heightByCode.forEach((v) => {
      if (v != null && v > m) m = v;
    });
    return m;
  }, [heightByCode]);

  const columns = useMemo(
    () => columnData(boundaries, colorByCode, heightByCode),
    [boundaries, colorByCode, heightByCode]
  );

  const layers = useMemo(() => {
    if (viewMode !== 'columns') return [];

    const pickHandlers = {
      onClick: (info: { object?: { properties?: { code?: string }; code?: string } }) => {
        const code = info.object?.properties?.code ?? info.object?.code ?? null;
        onSelect?.(code);
      },
      onHover: (info: { object?: { properties?: { code?: string }; code?: string } }) => {
        const code = info.object?.properties?.code ?? info.object?.code ?? null;
        onHover?.(code);
      },
      autoHighlight: true,
      highlightColor: highlightRgb,
      pickable: true,
    };

    return [
      new ColumnLayer({
        id: 'muni-columns',
        data: columns,
        diskResolution: 12,
        radius: 2500,
        elevationScale: 1,
        getPosition: (d) => d.position,
        getFillColor: (d) => {
          if (d.code === selectedCode || d.code === hoverCode) {
            return hexToRgba(PALETTE.periwinkle, 255);
          }
          return rgbaForValue(d.colorValue, breaks, paletteKey, 255, theme);
        },
        getElevation: (d) => heightScale(d.heightValue, maxHeight),
        transitions: reduceMotion ? undefined : { getElevation: HEIGHT_TRANSITION_MS, getFillColor: 400 },
        updateTriggers: {
          getElevation: [maxHeight, heightByCode],
          getFillColor: [breaks, paletteKey, colorByCode, theme, selectedCode, hoverCode],
        },
        ...pickHandlers,
      }),
    ];
  }, [
    viewMode,
    columns,
    breaks,
    paletteKey,
    maxHeight,
    colorByCode,
    heightByCode,
    onSelect,
    onHover,
    theme,
    reduceMotion,
    selectedCode,
    hoverCode,
    highlightRgb,
  ]);

  if (!layers.length) return null;
  return <DeckGLOverlay layers={layers} />;
}
