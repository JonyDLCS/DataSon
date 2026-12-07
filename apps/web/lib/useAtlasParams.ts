'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

export type AtlasViewMode = 'flat' | 'extruded' | 'columns' | 'terrain';

export type AtlasParams = {
  indicator: string;
  period: string;
  geo: string | null;
  mode: AtlasViewMode;
  heightIndicator: string | null;
};

const DEFAULTS: AtlasParams = {
  indicator: 'population_density',
  period: '2020',
  geo: null,
  mode: 'extruded',
  heightIndicator: null,
};

function parseParams(search: string): AtlasParams {
  const sp = new URLSearchParams(search);
  const mode = (sp.get('mode') as AtlasViewMode) || DEFAULTS.mode;
  const validModes: AtlasViewMode[] = ['flat', 'extruded', 'columns', 'terrain'];
  return {
    indicator: sp.get('indicator') ?? DEFAULTS.indicator,
    period: sp.get('period') ?? DEFAULTS.period,
    geo: sp.get('geo'),
    mode: validModes.includes(mode) ? mode : DEFAULTS.mode,
    heightIndicator: sp.get('heightIndicator'),
  };
}

// useSyncExternalStore needs the same object back while the URL is unchanged,
// otherwise it re-renders forever.
let cachedSearch: string | null = null;
let cachedParams: AtlasParams = DEFAULTS;

function getSnapshot(): AtlasParams {
  const search = window.location.search;
  if (search !== cachedSearch) {
    cachedSearch = search;
    cachedParams = parseParams(search);
  }
  return cachedParams;
}

function getServerSnapshot(): AtlasParams {
  return DEFAULTS;
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener('popstate', onStoreChange);
  return () => window.removeEventListener('popstate', onStoreChange);
}

export function useAtlasParams() {
  const params = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setParams = useCallback((patch: Partial<AtlasParams>) => {
    const current = parseParams(window.location.search);
    const next: AtlasParams = { ...current, ...patch };
    const sp = new URLSearchParams();
    sp.set('indicator', next.indicator);
    sp.set('period', next.period);
    if (next.geo) sp.set('geo', next.geo);
    if (next.mode !== DEFAULTS.mode) sp.set('mode', next.mode);
    if (next.heightIndicator) sp.set('heightIndicator', next.heightIndicator);
    const qs = sp.toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    window.history.replaceState(null, '', url);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  return useMemo(() => ({ params, setParams }), [params, setParams]);
}