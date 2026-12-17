# @freshcart/ui

Design tokens, the shared Tailwind preset and (from FC-07) the shared component library used by the mobile app (NativeWind) and the admin.

| Import | What it is |
| --- | --- |
| `@freshcart/ui` / `@freshcart/ui/tokens` | Colour, type, spacing, radius, motion tokens from `docs/05-design-guidelines.md` |
| `@freshcart/ui/tailwind-preset` | Tailwind 3.4 preset built from the tokens; light/dark via `--fc-*` CSS variables |

Only token values exist in the preset: `bg-surface-soft`, `text-ink-muted`, `p-4`, `rounded-xl`, `min-h-touch` work; `p-7`, `text-red-500` generate nothing.

```js
// apps/*/tailwind.config.js
module.exports = {
  presets: [require('@freshcart/ui/tailwind-preset').default],
  content: ['./app/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
};
```

```ts
import { colors, typography, duration } from '@freshcart/ui';
```

## Scripts

- `pnpm test`: token, contrast and preset tests.
- `pnpm a11y:contrast` (from the repo root): prints every colour pair with its WCAG ratio; fails below AA. Add new pairs to `CONTRAST_PAIRS` in `src/contrast.ts`.

Platform differences (`Platform.select`) live only here, never in feature code.
