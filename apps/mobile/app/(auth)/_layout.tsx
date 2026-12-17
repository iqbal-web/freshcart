import { Stack } from 'expo-router';

/**
 * Auth screens: a plain stack with no tab bar (US-A1). Welcome has no header; the others get a
 * platform back button (iOS "‹", Android "←") and show their title in the content.
 */
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        title: '',
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
    </Stack>
  );
}
