// Storybook only: apps have their own Tailwind configs with the same presets.
import nativewindPreset from 'nativewind/preset';

import preset from './src/tailwindPreset';

import type { Config } from 'tailwindcss';

const config = {
  presets: [nativewindPreset, preset],
  // NativeWind's web runtime requires class-based dark mode (ADR-017).
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}', './.storybook/**/*.{ts,tsx}'],
} satisfies Config;

export default config;
