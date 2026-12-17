import { Stack } from 'expo-router';

/** Auth screens: a plain stack with no tab bar (US-A1). */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
