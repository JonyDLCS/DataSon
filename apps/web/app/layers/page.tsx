import { AppShell } from '@/components/layout/AppShell';
import { MapLayerControl } from '@/components/maps/MapLayerControl';

export default function LayersPage() {
  return (
    <AppShell>
      <div className="p-8">
        <h2 className="font-heading text-2xl font-semibold">Data Layers</h2>
        <p className="mt-1 text-sm text-[#8FA3BC]">
          Combine spatial datasets in the Atlas map experience
        </p>
        <a href="/atlas" className="mt-4 inline-block text-sm text-cyan hover:underline">
          Open Atlas →
        </a>
        <div className="mt-6 max-w-md">
          <MapLayerControl />
        </div>
      </div>
    </AppShell>
  );
}
