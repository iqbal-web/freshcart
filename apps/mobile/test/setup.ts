/** Jest stand-ins for native modules that have no JS implementation in tests. */
import i18n from '@/lib/i18n';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () =>
  jest.requireActual('@react-native-community/netinfo/jest/netinfo-mock.js'),
);
// Real v4 UUIDs, as the device makes them (checkout request ids, FC-25).
jest.mock('expo-crypto', () => ({
  randomUUID: () => crypto.randomUUID(),
}));

// Stripe PaymentSheet (FC-26): ready and paid unless a test says otherwise through useStripe().
jest.mock('@stripe/stripe-react-native', () => {
  const sheet = {
    initPaymentSheet: jest.fn(() => Promise.resolve({})),
    presentPaymentSheet: jest.fn(() => Promise.resolve({})),
  };
  return {
    StripeProvider: ({ children }: { children: unknown }) => children,
    PaymentSheetError: { Failed: 'Failed', Canceled: 'Canceled', Timeout: 'Timeout' },
    handleURLCallback: jest.fn(() => Promise.resolve(false)),
    useStripe: () => sheet,
  };
});

// Order status pushes (FC-28): never asked yet, granted when asked, one token. Listeners do nothing.
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 6 },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  getPermissionsAsync: jest.fn(() =>
    Promise.resolve({ granted: false, status: 'undetermined', canAskAgain: true }),
  ),
  requestPermissionsAsync: jest.fn(() =>
    Promise.resolve({ granted: true, status: 'granted', canAskAgain: true }),
  ),
  getExpoPushTokenAsync: jest.fn(() =>
    Promise.resolve({ type: 'expo', data: 'ExponentPushToken[test]' }),
  ),
  getLastNotificationResponseAsync: jest.fn(() => Promise.resolve(null)),
  clearLastNotificationResponseAsync: jest.fn(() => Promise.resolve()),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addPushTokenListener: jest.fn(() => ({ remove: jest.fn() })),
}));

// Translations load as in the app; tests read English whatever the machine's language is.
void i18n.changeLanguage('en');
