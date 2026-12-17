import { Text, View } from 'react-native';

/** Home section title with an optional note on the right, e.g. "Deals this week · 6 offers". */
export function SectionHeader({ title, note }: { title: string; note?: string | undefined }) {
  return (
    <View className="flex-row items-baseline justify-between gap-3">
      <Text accessibilityRole="header" className="font-sans text-headline text-ink">
        {title}
      </Text>
      {note ? <Text className="font-sans text-caption text-ink-muted">{note}</Text> : null}
    </View>
  );
}
