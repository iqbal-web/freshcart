import { colors, type ColorScheme, type ColorToken } from './tokens';

/** WCAG 2.2 AA minimum ratios. */
export const AA = {
  /** Body text below 18.66 px bold / 24 px regular. */
  text: 4.5,
  /** Large text, icons, input borders and other meaningful graphics. */
  nonText: 3,
} as const;

/** sRGB channel (0–255) to linear light, per WCAG relative luminance. */
function linearise(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of a `#RRGGBB` colour, 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`Expected a #RRGGBB colour, got "${hex}"`);
  const [r = 0, g = 0, b = 0] = match.slice(1).map((part) => linearise(parseInt(part, 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours, from 1 to 21. Order does not matter. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [light, dark] = la > lb ? [la, lb] : [lb, la];
  return (light + 0.05) / (dark + 0.05);
}

export type ContrastPair = {
  fg: ColorToken;
  bg: ColorToken;
  min: number;
  /** Where the pair appears, for the report. */
  use: string;
};

/**
 * Foreground/background pairs the design guidelines put on screen. Add a pair here
 * whenever a component introduces a new combination.
 */
export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { fg: 'ink', bg: 'surface', min: AA.text, use: 'Primary text on cards and screens' },
  { fg: 'ink', bg: 'bg', min: AA.text, use: 'Primary text on page background' },
  { fg: 'ink', bg: 'surface-soft', min: AA.text, use: 'Text in chips and inputs' },
  { fg: 'ink-muted', bg: 'surface', min: AA.text, use: 'Captions, units, meta' },
  { fg: 'ink-muted', bg: 'bg', min: AA.text, use: 'Captions on page background' },
  {
    fg: 'ink-muted',
    bg: 'surface-soft',
    min: AA.text,
    use: 'Placeholder and helper text in inputs',
  },
  { fg: 'on-brand', bg: 'brand', min: AA.text, use: 'Primary button label' },
  { fg: 'brand', bg: 'surface', min: AA.text, use: 'Links, prices in focus, active tab label' },
  { fg: 'brand', bg: 'bg', min: AA.text, use: 'Links on page background' },
  { fg: 'accent', bg: 'surface', min: AA.nonText, use: 'Favourite heart, deal badge fill' },
  { fg: 'on-accent', bg: 'accent', min: AA.text, use: 'Cart count and deal badge text' },
  { fg: 'warning', bg: 'surface', min: AA.text, use: 'Low stock text ("Only 3 left")' },
  { fg: 'danger', bg: 'surface', min: AA.text, use: 'Form error text under a field' },
  { fg: 'danger', bg: 'surface-soft', min: AA.nonText, use: 'Border of an invalid input' },
  { fg: 'offline-ink', bg: 'offline', min: AA.text, use: 'Offline banner text' },
  { fg: 'surface', bg: 'ink', min: AA.text, use: 'Toast text and action (inverse)' },
];

export type ContrastResult = ContrastPair & {
  scheme: ColorScheme;
  ratio: number;
  passes: boolean;
};

/** Checks every pair in both schemes. */
export function checkContrast(pairs: readonly ContrastPair[] = CONTRAST_PAIRS): ContrastResult[] {
  const schemes: ColorScheme[] = ['light', 'dark'];
  return schemes.flatMap((scheme) =>
    pairs.map((pair) => {
      const ratio = contrastRatio(colors[scheme][pair.fg], colors[scheme][pair.bg]);
      return { ...pair, scheme, ratio, passes: ratio >= pair.min };
    }),
  );
}
