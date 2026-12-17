import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

import { useReducedMotion } from '../theme/useReducedMotion';
import { useThemeColors } from '../theme/useThemeColors';
import { duration } from '../tokens';

type Props = {
  shape?: 'rect' | 'circle' | 'text';
  /** Size and spacing classes, e.g. "h-24 w-full". */
  className?: string;
};

const SHAPE: Record<NonNullable<Props['shape']>, string> = {
  rect: 'rounded-xl',
  circle: 'rounded-full',
  text: 'h-4 rounded-sm',
};

/**
 * Loading placeholder that pulses gently; static under reduce motion. Hidden from screen
 * readers: the screen announces loading once instead.
 *
 * Classes go on a plain View because NativeWind does not style `Animated.View`; the animated
 * child only carries opacity and the token colour.
 */
export function Skeleton({ shape = 'rect', className = '' }: Props) {
  const isReducedMotion = useReducedMotion();
  const palette = useThemeColors();
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (isReducedMotion) {
      opacity.setValue(1);
      return;
    }
    const step = (toValue: number) =>
      Animated.timing(opacity, {
        toValue,
        duration: duration.screen * 2,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    const pulse = Animated.loop(Animated.sequence([step(0.5), step(1)]));
    pulse.start();
    return () => pulse.stop();
  }, [isReducedMotion, opacity]);

  return (
    <View
      testID="skeleton"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={`overflow-hidden ${SHAPE[shape]} ${className}`}
    >
      <Animated.View
        testID="skeleton-fill"
        style={{ flex: 1, opacity, backgroundColor: palette['surface-soft'] }}
      />
    </View>
  );
}
