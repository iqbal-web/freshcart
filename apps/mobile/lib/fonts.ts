// Per-weight subpaths: the package root requires all 14 faces, which would bundle ~560 KB of
// fonts we never use.
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Figtree_800ExtraBold } from '@expo-google-fonts/figtree/800ExtraBold';
import { fontFamily } from '@freshcart/ui/tokens';

import type { FontFamilyDefinition } from 'expo-font';

/**
 * Figtree faces used by the type scale (400, 600, 700, 800), registered under one family
 * so `fontWeight` picks the face on both platforms (expo-font multi-face families, SDK 58).
 */
export const FONT_FAMILIES: FontFamilyDefinition[] = [
  {
    fontFamily: fontFamily.sans,
    fontDefinitions: [
      { path: Figtree_400Regular, weight: 400 },
      { path: Figtree_600SemiBold, weight: 600 },
      { path: Figtree_700Bold, weight: 700 },
      { path: Figtree_800ExtraBold, weight: 800 },
    ],
  },
];
