import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppTabBar } from './AppTabBar';

import type { BottomTabBarProps } from 'expo-router/js-tabs';

let mockCartCount = 0;
jest.mock('@/features/cart/hooks/useCart', () => ({ useCartCount: () => mockCartCount }));

const NAMES = ['(home)', 'search', 'cart', 'orders', 'account'];

function props(activeIndex: number, defaultPrevented = false) {
  const navigation = {
    emit: jest.fn(() => ({ defaultPrevented })),
    navigateToTab: jest.fn(),
  };
  const state = {
    index: activeIndex,
    routes: NAMES.map((name) => ({ key: `${name}-key`, name, params: undefined })),
  };
  return {
    navigation,
    all: {
      state,
      emitter: { emit: navigation.emit },
      navigateToTab: navigation.navigateToTab,
      insets: { top: 0, right: 0, bottom: 34, left: 0 },
      descriptors: {},
    } as unknown as BottomTabBarProps,
  };
}

describe('AppTabBar', () => {
  it('shows the five tabs in order with the current one selected', async () => {
    await render(<AppTabBar {...props(3).all} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.props.accessibilityLabel)).toEqual([
      'Home',
      'Search',
      'Cart',
      'Orders',
      'Account',
    ]);
    expect(screen.getByRole('tab', { name: 'Orders' })).toBeSelected();
  });

  it('switches tab through the tabPress event', async () => {
    const { navigation, all } = props(0);
    await render(<AppTabBar {...all} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Cart' }));

    expect(navigation.emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'cart-key',
      canPreventDefault: true,
    });
    expect(navigation.navigateToTab).toHaveBeenCalledWith('cart-key');
  });

  it('pressing the current tab only emits tabPress (its stack pops to the root)', async () => {
    const { navigation, all } = props(0);
    await render(<AppTabBar {...all} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));

    expect(navigation.emit).toHaveBeenCalled();
    expect(navigation.navigateToTab).not.toHaveBeenCalled();
  });

  it('respects a prevented tabPress', async () => {
    const { navigation, all } = props(0, true);
    await render(<AppTabBar {...all} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Search' }));
    expect(navigation.navigateToTab).not.toHaveBeenCalled();
  });

  it('shows the cart count on the Cart tab (US-10)', async () => {
    mockCartCount = 3;
    await render(<AppTabBar {...props(0).all} />);
    expect(screen.getByRole('tab', { name: 'Cart, 3 items' })).toBeOnTheScreen();
    mockCartCount = 0;
  });
});
