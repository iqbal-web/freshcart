import { useEffect, useEffectEvent, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, Text, View } from 'react-native';

import { useColorScheme } from '../theme/ColorSchemeProvider';
import { useReducedMotion } from '../theme/useReducedMotion';
import { duration, toastDuration } from '../tokens';

type Props = {
  message: string;
  /** e.g. Undo after removing a cart item. Extends the display time to 4 s. */
  action?: { label: string; onPress: () => void };
  /** Called when the display time ends or the action is used. */
  onDismiss: () => void;
};

/**
 * Short confirmation shown above the tab bar. Announced to screen readers, dismissed after
 * 2.6 s (4 s with an action). The caller positions it and renders one at a time.
 */
export function Toast({ message, action, onDismiss }: Props) {
  const isReducedMotion = useReducedMotion();
  // Shadows only in light mode (docs/05-design-guidelines.md §1).
  const shadowClass = useColorScheme() === 'dark' ? '' : 'shadow-lg';
  const [opacity] = useState(() => new Animated.Value(isReducedMotion ? 1 : 0));
  const hasAction = action !== undefined;
  const actionLabel = action?.label;
  // Latest onDismiss without restarting the timer when the parent re-renders.
  const dismiss = useEffectEvent(() => onDismiss());

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(
      actionLabel ? `${message}. ${actionLabel}` : message,
    );
    const timer = setTimeout(dismiss, hasAction ? toastDuration.withAction : toastDuration.default);
    return () => clearTimeout(timer);
  }, [message, hasAction, actionLabel]);

  useEffect(() => {
    if (isReducedMotion) {
      opacity.setValue(1);
      return;
    }
    Animated.timing(opacity, {
      toValue: 1,
      duration: duration.base,
      useNativeDriver: true,
    }).start();
  }, [isReducedMotion, opacity]);

  return (
    // NativeWind does not style Animated.View: it only fades; the View inside carries the classes.
    <Animated.View accessibilityLiveRegion="polite" style={{ opacity }}>
      <View
        className={`mx-gutter min-h-touch flex-row items-center gap-3 rounded-lg bg-ink px-4 py-3 ${shadowClass}`}
      >
        <Text className="flex-1 font-sans text-body text-surface">{message}</Text>
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={() => {
              action.onPress();
              onDismiss();
            }}
            className="min-h-touch justify-center px-2"
          >
            <Text className="font-sans text-label font-bold text-surface underline">
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}
