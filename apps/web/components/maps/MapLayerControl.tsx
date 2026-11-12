'use client';

import { useEffect, useState } from 'react';
import { fetchJson } from '@/lib/api';

type Layer = { id: string; name: string; type: string; domain?: string };

export function MapLayerControl() {
  const [layers, setLayers] = useState<Layer[]>([]);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchJson<{ layers: Layer[] }>('/map/layers')
      .then((res) => setLayers(res.layers))
      .catch(() => setLayers([]));
  }, []);

  return (
    <div className="rounded-lg border border-border bg-panel p-4">
      {layers.map((layer) => (
        <label key={layer.id} className="flex items-center gap-2 py-2 text-sm">
          <input
            type="checkbox"
            checked={enabled[layer.id] ?? layer.id === 'municipalities'}
            onChange={(e) => setEnabled((s) => ({ ...s, [layer.id]: e.target.checked }))}
          />
          <span>{layer.name}</span>
          <span className="ml-auto text-[10px] uppercase text-[#6B7D96]">{layer.type}</span>
        </label>
      ))}
    </div>
  );
}
