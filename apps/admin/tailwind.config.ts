import preset from '@freshcart/ui/tailwind-preset';
import { fontFamily } from '@freshcart/ui/tokens';

import type { Config } from 'tailwindcss';

const config = {
  presets: [preset],
  content: ['./app/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // next/font hashes the family name; point font-sans at its CSS variable instead.
      fontFamily: { sans: ['var(--font-figtree)', ...fontFamily.fallback] },
    },
  },
} satisfies Config;

export default config;
