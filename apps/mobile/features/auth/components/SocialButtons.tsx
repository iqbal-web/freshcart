import { Button } from '@freshcart/ui';
import { Platform, Text, View } from 'react-native';

const noop = () => undefined;

/**
 * Apple (iOS only) and Google sign-in, shown as v2 placeholders (US-A7): visible so the layout
 * is final, disabled so nobody taps into a dead end.
 */
export function SocialButtons() {
  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-px flex-1 bg-line" />
        <Text className="font-sans text-caption text-ink-muted">or</Text>
        <View className="h-px flex-1 bg-line" />
      </View>
      {Platform.OS === 'ios' ? (
        <Button
          label="Continue with Apple"
          variant="secondary"
          onPress={noop}
          disabled
          fullWidth
          accessibilityHint="Coming soon"
        />
      ) : null}
      <Button
        label="Continue with Google"
        variant="secondary"
        onPress={noop}
        disabled
        fullWidth
        accessibilityHint="Coming soon"
      />
      <Text className="text-center font-sans text-caption text-ink-muted">
        Apple and Google sign-in are coming soon.
      </Text>
    </View>
  );
}
