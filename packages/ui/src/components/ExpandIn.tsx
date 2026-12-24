import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { useReducedMotion } from '../theme/useReducedMotion';
import { duration } from '../tokens';

type Props = {
  /** Grow in when this mounts. Read once: later changes do not replay it. */
  play: boolean;
  /** Where it grows from: the edge of the control it replaces. */
  from?: 'right' | 'center';
  children: ReactNode;
};

/**
 * The stepper expanding from the add button it replaces (docs/05 §5, FC-43): scales and fades in
 * from `from` over the base duration, easing out. Shown as is when `play` is false and under
 * reduce motion.
 *
 * Only transform and opacity move, on the native driver, so layout is never animated: the
 * children take their full size at once and nothing around them shifts.
 */
export function ExpandIn({ play, from = 'right', children }: Props) {
  const isReducedMotion = useReducedMotion();
  const [shouldPlay] = useState(play);
  const [progress] = useState(() => new Animated.Value(shouldPlay ? 0 : 1));

  useEffect(() => {
    if (!shouldPlay || isReducedMotion) {
      progress.setValue(1);
      return;
    }
    const grow = Animated.timing(progress, {
      toValue: 1,
      duration: duration.base,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    grow.start();
    return () => grow.stop();
  }, [shouldPlay, isReducedMotion, progress]);

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  return (
    <Animated.View
      testID={shouldPlay ? 'expand-in-playing' : undefined}
      style={{
        opacity: progress,
        transform: [{ scale }],
        transformOrigin: from === 'right' ? 'right center' : 'center',
      }}
    >
      {children}
    </Animated.View>
  );
}

/**
 * True from the render where `quantity` goes from 0 to more for the same `id`: the moment an add
 * button turns into a stepper. False on first render, when the id changes (a recycled list cell
 * now showing another product) and once the quantity is back to 0.
 */
export function useJustAdded(id: string, quantity: number): boolean {
  const [seen, setSeen] = useState({ id, quantity });
  const [justAdded, setJustAdded] = useState(false);
  if (seen.id !== id || seen.quantity !== quantity) {
    setSeen({ id, quantity });
    setJustAdded(seen.id === id && seen.quantity === 0 && quantity > 0);
  }
  return justAdded;
}
