import { Text, View } from 'react-native';

import { formatMoney } from '../format';

type BaseProps = {
  cents: number;
  /** BCP 47 locale for formatting; defaults to en-US. */
  locale?: string;
  size?: 'md' | 'lg';
};

type Props =
  | (BaseProps & { compareAtCents?: undefined; accessibilityLabel?: string })
  | (BaseProps & {
      compareAtCents: number;
      /**
       * Required with a compare-at price: a strikethrough is visual only, so the label must
       * say both prices, e.g. "Now $1.99, was $2.49".
       */
      accessibilityLabel: string;
    });

/**
 * Price with an optional struck-through compare-at price. Never truncated: wraps at large
 * font sizes instead.
 */
export function PriceTag({
  cents,
  compareAtCents,
  locale,
  size = 'md',
  accessibilityLabel,
}: Props) {
  const options = locale === undefined ? {} : { locale };
  const price = formatMoney(cents, options);
  const hasCompare = compareAtCents !== undefined && compareAtCents > cents;

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? price}
      className="flex-row flex-wrap items-baseline gap-x-2"
    >
      <Text
        className={`font-sans font-bold text-ink ${size === 'lg' ? 'text-headline' : 'text-label'}`}
      >
        {price}
      </Text>
      {hasCompare ? (
        <Text className="font-sans text-caption text-ink-muted line-through">
          {formatMoney(compareAtCents, options)}
        </Text>
      ) : null}
    </View>
  );
}
