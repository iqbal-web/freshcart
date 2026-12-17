import { type ComponentType } from 'react';
import { Text, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';
import { iconSize } from '../tokens';

import { Button, type IconProps } from './Button';

type Props = {
  title: string;
  body?: string;
  icon?: ComponentType<IconProps>;
  action?: { label: string; onPress: () => void };
};

/** Shown by every list with no items: what happened and what to do next. */
export function EmptyState({ title, body, icon: Icon, action }: Props) {
  const palette = useThemeColors();

  return (
    <View className="items-center gap-3 px-6 py-10">
      {Icon ? (
        <View
          importantForAccessibility="no-hide-descendants"
          className="items-center justify-center rounded-full bg-surface-soft p-5"
        >
          <Icon
            size={iconSize.illustration}
            color={palette['ink-muted']}
            strokeWidth={iconSize.strokeWidth}
          />
        </View>
      ) : null}
      <Text accessibilityRole="header" className="text-center font-sans text-headline text-ink">
        {title}
      </Text>
      {body ? <Text className="text-center font-sans text-body text-ink-muted">{body}</Text> : null}
      {action ? (
        <View className="pt-2">
          <Button label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}
