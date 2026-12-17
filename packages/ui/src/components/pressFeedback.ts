import { Platform, type PressableAndroidRippleConfig } from 'react-native';

/**
 * Press feedback per platform (docs/05-design-guidelines.md §4): ripple on Android,
 * opacity on iOS. Returns props to spread on a `Pressable`.
 */
export function pressFeedback(rippleColor: string): {
  android_ripple?: PressableAndroidRippleConfig;
  pressedClassName: string;
} {
  return Platform.OS === 'android'
    ? { android_ripple: { color: rippleColor, borderless: false }, pressedClassName: '' }
    : { pressedClassName: 'active:opacity-70' };
}
