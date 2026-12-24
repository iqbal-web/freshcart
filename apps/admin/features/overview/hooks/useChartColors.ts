'use client';

import { colors, type ColorScheme } from '@freshcart/ui/tokens';
import { useSyncExternalStore } from 'react';

const DARK = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(DARK);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const getScheme = (): ColorScheme => (window.matchMedia(DARK).matches ? 'dark' : 'light');

/**
 * The token colours the charts draw with, for the scheme in use (ADR-052). Recharts sets colours
 * as SVG attributes, where CSS variables do not apply, so the values come from the same tokens
 * the CSS variables are made from. The server renders the light scheme.
 */
export function useChartColors() {
  const scheme = useSyncExternalStore(subscribe, getScheme, (): ColorScheme => 'light');
  const c = colors[scheme];
  return {
    /** Today, the main series (docs/05 §8). */
    today: c.brand,
    /** Yesterday, the comparison. */
    yesterday: c['ink-muted'],
    grid: c.line,
    tick: c['ink-muted'],
    surface: c.surface,
  };
}
