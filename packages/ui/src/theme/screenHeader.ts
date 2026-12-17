import { Platform } from 'react-native';

import { fontFamily, typography } from '../tokens';

type TitleStyle = {
  fontFamily: string;
  fontSize?: number;
  fontWeight: '600' | '700' | '800';
};

export type ScreenHeaderStyle = {
  /** iOS large title that collapses on scroll. */
  largeTitle: boolean;
  titleAlign: 'left' | 'center';
  titleStyle: TitleStyle;
  largeTitleStyle: TitleStyle;
};

/**
 * Header style for tab roots (docs/05 §3 and §4). iOS: large title (30/800) that collapses to
 * the system 17 pt centred title. Android: 22/600 top app bar, left aligned. Lives in the UI kit
 * because platform differences stay here, never in feature screens.
 */
export function tabRootHeaderFor(os: typeof Platform.OS): ScreenHeaderStyle {
  const largeTitleStyle: TitleStyle = {
    fontFamily: fontFamily.sans,
    fontSize: typography.display.fontSize,
    fontWeight: '800',
  };
  if (os === 'ios') {
    return {
      largeTitle: true,
      titleAlign: 'center',
      titleStyle: { fontFamily: fontFamily.sans, fontWeight: '700' },
      largeTitleStyle,
    };
  }
  return {
    largeTitle: false,
    titleAlign: 'left',
    titleStyle: {
      fontFamily: fontFamily.sans,
      fontSize: typography.title.fontSize,
      fontWeight: '600',
    },
    largeTitleStyle,
  };
}

export const tabRootHeader: ScreenHeaderStyle = tabRootHeaderFor(Platform.OS);
