import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * The last answer from the OS, shared by every component. A component mounted after the first
 * answer starts with it, so an animation that plays on mount (a stepper growing in, a timeline
 * step filling, FC-43) never starts moving before it learns motion is reduced.
 */
let lastKnown = false;

/**
 * True when the user asked the OS to reduce motion. Every non-essential animation in `ui`
 * checks this (docs/05-design-guidelines.md §5).
 */
export function useReducedMotion(): boolean {
  const [isReduced, setIsReduced] = useState(lastKnown);

  useEffect(() => {
    let isMounted = true;
    const update = (value: boolean) => {
      lastKnown = value;
      if (isMounted) setIsReduced(value);
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(update);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  return isReduced;
}
