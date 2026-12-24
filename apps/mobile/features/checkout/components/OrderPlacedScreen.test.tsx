import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { addDays, storeDay } from '../logic/slots';

import { OrderPlacedScreen, type OrderPlacedParams } from './OrderPlacedScreen';

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: mockNavigate, replace: mockReplace }),
}));
// The permission ask is covered by its own tests (usePush.test.tsx).
jest.mock('@/features/notifications/usePush', () => ({ useAskForPushAfterOrder: jest.fn() }));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const renderScreen = (params: OrderPlacedParams) =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <OrderPlacedScreen {...params} />
    </SafeAreaProvider>,
  );

// 08:00–10:00 in Dhaka (UTC+6) tomorrow on the store's clock.
const tomorrow = addDays(storeDay(), 1);
const startsAt = `${tomorrow}T02:00:00Z`;
const endsAt = `${tomorrow}T04:00:00Z`;

beforeEach(() => jest.clearAllMocks());

describe('OrderPlacedScreen (FC-25)', () => {
  it('confirms the order: number, delivery time and cash to pay', async () => {
    await renderScreen({ number: 'FC-1042', total: '557', startsAt, endsAt });
    expect(screen.getByRole('header', { name: 'Thanks! Your order is in.' })).toBeOnTheScreen();
    expect(screen.getByText('Order FC-1042')).toBeOnTheScreen();
    expect(screen.getByText('Arriving Tomorrow, 8 AM–10 AM')).toBeOnTheScreen();
    expect(screen.getByText('Pay $5.57 in cash when it arrives.')).toBeOnTheScreen();
  });

  it('says a card order is paid instead of asking for cash (FC-26)', async () => {
    await renderScreen({ number: 'FC-1042', total: '557', paid: 'card' });
    expect(screen.getByText('Paid $5.57 by card.')).toBeOnTheScreen();
    expect(screen.queryByText(/in cash/)).not.toBeOnTheScreen();
  });

  it('opens live tracking in its place (FC-27)', async () => {
    const id = '00000000-0000-4000-8000-0000000000d1';
    await renderScreen({ id, number: 'FC-1042' });
    await fireEvent.press(screen.getByRole('button', { name: 'Track order' }));
    expect(mockReplace).toHaveBeenCalledWith({ pathname: '/orders/[id]/track', params: { id } });
  });

  it('leaves out details a link got wrong', async () => {
    await renderScreen({ id: '../x', number: '<b>1</b>', total: '-5', startsAt: 'soon', endsAt });
    expect(screen.getByText('Thanks! Your order is in.')).toBeOnTheScreen();
    expect(screen.queryByText(/^Order /)).not.toBeOnTheScreen();
    expect(screen.queryByText(/^Arriving/)).not.toBeOnTheScreen();
    expect(screen.queryByText(/in cash/)).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Track order' })).not.toBeOnTheScreen();
  });

  it('leads on to the orders or back to shopping', async () => {
    await renderScreen({ number: 'FC-1042' });
    await fireEvent.press(screen.getByRole('button', { name: 'View orders' }));
    expect(mockNavigate).toHaveBeenCalledWith('/orders');
    await fireEvent.press(screen.getByRole('button', { name: 'Keep shopping' }));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });
});
