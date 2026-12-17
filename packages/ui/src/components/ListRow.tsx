import { type ComponentType, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';
import { iconSize } from '../tokens';

import { type IconProps } from './Button';
import { pressFeedback } from './pressFeedback';

type Props = {
  title: string;
  /** Secondary line, e.g. "3 saved addresses". */
  meta?: string;
  icon?: ComponentType<IconProps>;
  /** Trailing chevron for rows that open another screen. */
  chevron?: ComponentType<IconProps>;
  /** Trailing content such as a Switch or a count. */
  right?: ReactNode;
  onPress?: () => void;
};

/** Account and settings row. Pressable (and announced as a button) only with `onPress`. */
export function ListRow({ title, meta, icon: Icon, chevron: Chevron, right, onPress }: Props) {
  const palette = useThemeColors();
  const { pressedClassName, ...feedback } = pressFeedback(palette.line);

  const content = (
    <>
      {Icon ? (
        <View importantForAccessibility="no-hide-descendants">
          <Icon
            size={iconSize.inline}
            color={palette['ink-muted']}
            strokeWidth={iconSize.strokeWidth}
          />
        </View>
      ) : null}
      <View className="flex-1 gap-1 py-3">
        <Text className="font-sans text-label text-ink">{title}</Text>
        {meta ? <Text className="font-sans text-caption text-ink-muted">{meta}</Text> : null}
      </View>
      {right}
      {Chevron ? (
        <View importantForAccessibility="no-hide-descendants">
          <Chevron
            size={iconSize.inline}
            color={palette['ink-muted']}
            strokeWidth={iconSize.strokeWidth}
          />
        </View>
      ) : null}
    </>
  );

  const rowClass = 'min-h-touch flex-row items-center gap-3 bg-surface px-gutter';

  if (!onPress) {
    return <View className={rowClass}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={meta ? `${title}, ${meta}` : title}
      onPress={onPress}
      className={`${rowClass} ${pressedClassName}`}
      {...feedback}
    >
      {content}
    </Pressable>
  );
}
