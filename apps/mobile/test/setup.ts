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

// Translations load as in the app; tests read English whatever the machine's language is.
void i18n.changeLanguage('en');
