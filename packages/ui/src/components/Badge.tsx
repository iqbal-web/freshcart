import { Text, View } from 'react-native';

/** Counts above this show as "99+". */
export const BADGE_MAX_COUNT = 99;

type Props =
  | {
      variant: 'count';
      count: number;
      /** e.g. "3 items in cart". Required because a bare number is meaningless when read out. */
      accessibilityLabel: string;
    }
  | {
      /** Text badges always carry words, so state is never shown by colour alone. */
      variant: 'deal' | 'lowStock';
      label: string;
    };

/**
 * Small status label: deal ("20% off"), low stock ("Only 3 left") or a cart count.
 * A count of zero renders nothing.
 */
export function Badge(props: Props) {
  if (props.variant === 'count') {
    if (props.count <= 0) return null;
    const text = props.count > BADGE_MAX_COUNT ? `${BADGE_MAX_COUNT}+` : String(props.count);
    return (
      <View
        accessible
        accessibilityLabel={props.accessibilityLabel}
        className="min-h-badge min-w-badge items-center justify-center rounded-full bg-accent px-1"
      >
        <Text className="font-sans text-micro font-bold text-on-accent">{text}</Text>
      </View>
    );
  }

  const isDeal = props.variant === 'deal';
  return (
    <View
      className={`self-start rounded-sm px-2 py-1 ${
        isDeal ? 'bg-accent' : 'border border-warning bg-surface'
      }`}
    >
      <Text
        className={`font-sans text-micro font-bold ${isDeal ? 'text-on-accent' : 'text-warning'}`}
      >
        {props.label}
      </Text>
    </View>
  );
}
