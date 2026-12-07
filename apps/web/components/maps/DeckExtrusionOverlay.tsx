'use client';

import { useMap } from 'react-map-gl/maplibre';
import { MapboxOverlay } from '@deck.gl/mapbox';
import { ColumnLayer, GeoJsonLayer } from '@deck.gl/layers';
import type { Layer } from '@deck.gl/core';
import { useEffect, useMemo, useRef } from 'react';
import type { IControl } from 'maplibre-gl';
import type { AtlasViewMode } from '@/lib/useAtlasParams';
import { heightScale, rgbaForValue } from '@/lib/scales';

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

function enrichedGeoJson(
  boundaries: GeoJSON.FeatureCollection,
  colorByCode: Map<string, number | null>,
  heightByCode: Map<string, number | null>
): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: boundaries.features.map((f) => {
      const code = String(f.properties?.code ?? '');
      return {
        ...f,
        properties: {
          ...f.properties,
          code,
          colorValue: colorByCode.get(code) ?? null,
          heightValue: heightByCode.get(code) ?? null,
        },
      };
    }),
  };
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

  const maxHeight = useMemo(() => {
    let m = 0;
    heightByCode.forEach((v) => {
      if (v != null && v > m) m = v;
    });
    return m;
  }, [heightByCode]);

  const geoData = useMemo(
    () => enrichedGeoJson(boundaries, colorByCode, heightByCode),
    [boundaries, colorByCode, heightByCode]
  );

  const columns = useMemo(
    () => columnData(boundaries, colorByCode, heightByCode),
    [boundaries, colorByCode, heightByCode]
  );

  const layers = useMemo(() => {
    if (viewMode === 'flat') return [];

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
      highlightColor: [57, 189, 235, 120] as [number, number, number, number],
      pickable: true,
    };

    if (viewMode === 'columns') {
      return [
        new ColumnLayer({
          id: 'muni-columns',
          data: columns,
          diskResolution: 12,
          radius: 2500,
          elevationScale: 1,
          getPosition: (d) => d.position,
          getFillColor: (d) => rgbaForValue(d.colorValue, breaks, paletteKey, 220),
          getElevation: (d) => heightScale(d.heightValue, maxHeight),
          transitions: { getElevation: 600, getFillColor: 400 },
          updateTriggers: {
            getElevation: [maxHeight, heightByCode],
            getFillColor: [breaks, paletteKey, colorByCode],
          },
          ...pickHandlers,
        }),
      ];
    }

    if (viewMode === 'extruded' || viewMode === 'terrain') {
      const extruded = viewMode === 'extruded' || viewMode === 'terrain';
      return [
        new GeoJsonLayer({
          id: 'muni-3d',
          data: geoData,
          extruded,
          wireframe: false,
          getFillColor: (f) =>
            rgbaForValue(
              f.properties?.colorValue as number | null,
              breaks,
              paletteKey,
              selectedCode === f.properties?.code || hoverCode === f.properties?.code ? 255 : 210
            ),
          getElevation: (f) =>
            heightScale(f.properties?.heightValue as number | null, maxHeight),
          getLineColor: [38, 55, 75, 180],
          lineWidthMinPixels: 1,
          transitions: { getElevation: 600, getFillColor: 400 },
          updateTriggers: {
            getElevation: [maxHeight, heightByCode],
            getFillColor: [breaks, paletteKey, colorByCode, selectedCode, hoverCode],
          },
          ...pickHandlers,
        }),
      ];
    }

    return [];
  }, [
    viewMode,
    columns,
    geoData,
    breaks,
    paletteKey,
    maxHeight,
    colorByCode,
    heightByCode,
    selectedCode,
    hoverCode,
    onSelect,
    onHover,
  ]);

  if (!layers.length) return null;
  return <DeckGLOverlay layers={layers} />;
}