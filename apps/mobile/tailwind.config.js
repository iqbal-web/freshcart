/**
 * NativeWind preset first, then the FreshCart preset so token values win.
 * Tailwind loads the TypeScript preset through its own loader (jiti).
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  presets: [require('nativewind/preset'), require('@freshcart/ui/tailwind-preset').default],
  // NativeWind's web runtime throws with 'media' (it watches <html> classes). Native still
  // follows the system scheme, and colours come from vars() on the root view (lib/theme.ts).
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './features/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
};
