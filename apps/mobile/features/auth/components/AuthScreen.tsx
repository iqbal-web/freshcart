import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ReactNode } from 'react';

type Props = { title: string; subtitle?: string; children: ReactNode };

/**
 * Shared frame for sign in, sign up and verify: title, scrolling content that stays above the
 * keyboard, and taps that still reach buttons while the keyboard is open.
 */
export function AuthScreen({ title, subtitle, children }: Props) {
  return (
    <SafeAreaView edges={['bottom']} className="flex-1 bg-surface">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-6 px-gutter pb-8 pt-4"
        >
          <View className="gap-2">
            <Text accessibilityRole="header" className="font-sans text-title text-ink">
              {title}
            </Text>
            {subtitle ? (
              <Text className="font-sans text-body text-ink-muted">{subtitle}</Text>
            ) : null}
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
