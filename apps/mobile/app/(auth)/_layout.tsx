import { IconButton } from '@freshcart/ui';
import { Stack, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';

/**
 * Auth screens: a plain stack with no tab bar (US-A1). Welcome has no header; the others get a
 * platform back button and show their title in the content. Opened from a tab (a guest tapping
 * Sign in), the auth stack starts at that screen, so it gets a Close button back to the tab.
 */
export default function AuthLayout() {
  const router = useRouter();

  return (
    <Stack
      screenOptions={({ navigation }) => ({
        title: '',
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        ...(!navigation.canGoBack() && router.canGoBack()
          ? {
              headerLeft: () => (
                <IconButton icon={X} accessibilityLabel="Close" onPress={() => router.back()} />
              ),
            }
          : {}),
      })}
    >
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
    </Stack>
  );
}
