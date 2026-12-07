'use client';

type Props = {
  dataLabel: string;
  showData: boolean;
  showBoundaries: boolean;
  onShowData: (value: boolean) => void;
  onShowBoundaries: (value: boolean) => void;
};

export function MapLayerControl({
  dataLabel,
  showData,
  showBoundaries,
  onShowData,
  onShowBoundaries,
}: Props) {
  return (
    <div className="rounded-lg border border-border bg-panel/95 p-3 text-sm backdrop-blur">
      <p className="mb-2 text-xs text-muted">Layers</p>
      <label className="flex cursor-pointer items-center gap-2 py-1">
        <input
          type="checkbox"
          checked={showData}
          onChange={(e) => onShowData(e.target.checked)}
          className="accent-cyan"
        />
        <span>{dataLabel}</span>
      </label>
      <label className="flex cursor-pointer items-center gap-2 py-1">
        <input
          type="checkbox"
          checked={showBoundaries}
          onChange={(e) => onShowBoundaries(e.target.checked)}
          className="accent-cyan"
        />
        <span>Municipal boundaries</span>
      </label>
    </div>
  );
}
