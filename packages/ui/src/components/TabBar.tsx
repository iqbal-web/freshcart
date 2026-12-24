import { type ComponentType, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';

import { useReducedMotion } from '../theme/useReducedMotion';
import { useThemeColors } from '../theme/useThemeColors';
import { duration, iconSize } from '../tokens';

import { Badge } from './Badge';
import { type IconProps } from './Button';
import { pressFeedback } from './pressFeedback';

export type TabBarItem = {
  key: string;
  label: string;
  icon: ComponentType<IconProps>;
  /** Cart count. `accessibilityLabel` is read after the tab name, e.g. "3 items in cart". */
  badge?: { count: number; accessibilityLabel: string } | undefined;
};

type Props = {
  items: readonly TabBarItem[];
  activeKey: string;
  onPress: (key: string) => void;
  onLongPress?: ((key: string) => void) | undefined;
  /** Bottom safe-area inset (home indicator / gesture bar), from the app. */
  bottomInset: number;
};

const isAndroid = Platform.OS === 'android';

/** How far tab labels grow with the font scale (FC-41): 130%, so the longest Bangla label fits. */
export const TAB_LABEL_MAX_SCALE = 1.3;

/**
 * Bottom tab bar (docs/05 §4). iOS: icon and label, active in `brand`. Android: Material 3
 * navigation bar with a pill behind the active icon. Each tab is announced as a tab with its
 * selected state, and the cart count is read as words.
 */
export function TabBar({ items, activeKey, onPress, onLongPress, bottomInset }: Props) {
  const palette = useThemeColors();
  const { pressedClassName, ...feedback } = pressFeedback(palette.line);

  return (
    <View
      accessibilityRole="tabbar"
      className="flex-row border-t border-line bg-surface"
      style={{ paddingBottom: bottomInset }}
    >
      {items.map(({ key, label, icon: Icon, badge }) => {
        const active = key === activeKey;
        const showBadge = badge !== undefined && badge.count > 0;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={showBadge ? `${label}, ${badge.accessibilityLabel}` : label}
            onPress={() => onPress(key)}
            onLongPress={onLongPress ? () => onLongPress(key) : undefined}
            className={`h-tab-bar flex-1 items-center justify-center gap-1 ${pressedClassName}`}
            {...feedback}
          >
            <View
              className={`items-center justify-center rounded-full px-5 py-1 ${
                isAndroid && active ? 'bg-brand/15' : ''
              }`}
            >
              <Icon
                size={iconSize.tab}
                color={active ? palette.brand : palette['ink-muted']}
                strokeWidth={iconSize.strokeWidth}
              />
              {showBadge ? (
                // Read as part of the tab label above, so hidden here.
                <View
                  className="absolute right-2 top-0"
                  importantForAccessibility="no-hide-descendants"
                  accessibilityElementsHidden
                >
                  <BouncingBadge
                    count={badge.count}
                    accessibilityLabel={badge.accessibilityLabel}
                  />
                </View>
              ) : null}
            </View>
            <Text
              className={`font-sans text-micro ${active ? 'text-brand' : 'text-ink-muted'}`}
              numberOfLines={1}
              // Five labels share the width, so they grow only so far with the font scale, as on
              // the platforms' own tab bars; the tab's accessible name is always the full label.
              maxFontSizeMultiplier={TAB_LABEL_MAX_SCALE}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * The count badge, which bounces when the count goes up (US-10: the cart badge animates on
 * add). Still under reduce motion.
 */
function BouncingBadge({
  count,
  accessibilityLabel,
}: {
  count: number;
  accessibilityLabel: string;
}) {
  const isReducedMotion = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const previous = useRef(count);

  useEffect(() => {
    const grew = count > previous.current;
    previous.current = count;
    if (!grew || isReducedMotion) return;
    // Up easing out, back easing in (docs/05 §5: ease-out to enter, ease-in to exit).
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.3,
        duration: duration.press,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: duration.press,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [count, isReducedMotion, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Badge variant="count" count={count} accessibilityLabel={accessibilityLabel} />
    </Animated.View>
  );
}
