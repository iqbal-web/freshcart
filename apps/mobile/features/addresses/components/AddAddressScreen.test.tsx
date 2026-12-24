import { AddressError, addAddress, deleteAddress, updateAddress } from '@freshcart/api';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { Alert, type AlertButton } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Address } from '@freshcart/types';

import { AddAddressScreen } from './AddAddressScreen';

import type * as ReactModule from 'react';
import type * as ReactNativeModule from 'react-native';

import { useToastStore } from '@/features/feedback/toastStore';
import { createTestQueryClient } from '@/test/queryClient';

const mockBack = jest.fn();
const mockAnimate = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack }) }));
jest.mock('@/features/auth/session', () => ({ useSession: () => ({ status: 'signedIn' }) }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/secureStorage');
jest.mock('@/features/network/components/NetworkBanner', () => ({ NetworkBanner: () => null }));
jest.mock('@freshcart/api', () => ({
  ...jest.requireActual<object>('@freshcart/api'),
  addAddress: jest.fn(),
  updateAddress: jest.fn(),
  deleteAddress: jest.fn(),
}));
// The native map becomes a plain view that keeps its props, so tests can fire its events.
jest.mock('react-native-maps', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual<typeof ReactModule>('react');
  const { View } = jest.requireActual<typeof ReactNativeModule>('react-native');
  const MapView = forwardRef((props: object, ref) => {
    useImperativeHandle(ref, () => ({ animateToRegion: mockAnimate }));
    return <View {...props} />;
  });
  return { __esModule: true, default: MapView };
});
jest.mock('expo-location', () => ({
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied' },
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));

const addMock = jest.mocked(addAddress);
const geocode = jest.mocked(Location.reverseGeocodeAsync);
const permission = jest.mocked(Location.requestForegroundPermissionsAsync);
const position = jest.mocked(Location.getCurrentPositionAsync);

const stored: Address = {
  id: '00000000-0000-4000-8000-0000000000a9',
  label: 'Home',
  line1: '12 Market Street',
  line2: null,
  city: 'Dhaka',
  lat: null,
  lng: null,
  isDefault: true,
};

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderScreen(address?: Address) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={createTestQueryClient()}>
        <AddAddressScreen {...(address ? { address } : {})} />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

const field = (name: string) => screen.getByLabelText(name);
const save = () => fireEvent.press(screen.getByRole('button', { name: 'Save address' }));

/** The shopper drags the map so it settles on `latitude`, `longitude`. */
async function moveMapTo(latitude: number, longitude: number) {
  await fireEvent(screen.getByTestId('address-map-area'), 'touchStart');
  await fireEvent(screen.getByTestId('address-map'), 'regionChangeComplete', {
    latitude,
    longitude,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ queue: [] });
  addMock.mockResolvedValue(stored);
  geocode.mockResolvedValue([]);
});

describe('AddAddressScreen (FC-22)', () => {
  it('saves a typed address without a pin, then goes back', async () => {
    await renderScreen();
    await fireEvent.changeText(field('Street address'), '12 Market Street');
    await fireEvent.changeText(field('City'), 'Dhaka');
    await save();

    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(addMock).toHaveBeenCalledWith(
      {},
      {
        label: 'Home',
        line1: '12 Market Street',
        line2: undefined,
        city: 'Dhaka',
        makeDefault: false,
        pin: null,
      },
    );
    expect(useToastStore.getState().queue[0]?.message).toBe('Address saved');
  });

  it('shows what is missing and sends nothing', async () => {
    await renderScreen();
    await save();
    expect(await screen.findByText('Enter the street address')).toBeOnTheScreen();
    expect(screen.getByText('Enter the city')).toBeOnTheScreen();
    expect(addMock).not.toHaveBeenCalled();
  });

  it('switches the name with the chips and can make it the default', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Work' }));
    expect(field('Name')).toHaveDisplayValue('Work');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Make this my default address' }));
    await fireEvent.changeText(field('Street address'), '7 Mill Lane');
    await fireEvent.changeText(field('City'), 'Dhaka');
    await save();
    await waitFor(() =>
      expect(addMock).toHaveBeenCalledWith(
        {},
        expect.objectContaining({ label: 'Work', makeDefault: true }),
      ),
    );
  });

  it('fills the street and city from where the map stops, and saves the pin', async () => {
    geocode.mockResolvedValue([
      {
        streetNumber: '12',
        street: 'Market Street',
        city: 'Dhaka',
      } as Location.LocationGeocodedAddress,
    ]);
    await renderScreen();
    await moveMapTo(23.810331234, 90.412518999);

    await waitFor(() => expect(field('Street address')).toHaveDisplayValue('12 Market Street'));
    expect(field('City')).toHaveDisplayValue('Dhaka');
    await save();
    await waitFor(() =>
      expect(addMock).toHaveBeenCalledWith(
        {},
        expect.objectContaining({ pin: { lat: 23.81033, lng: 90.41252 } }),
      ),
    );
  });

  it('never overwrites what the shopper typed', async () => {
    geocode.mockResolvedValue([
      { street: 'Market Street', city: 'Dhaka' } as Location.LocationGeocodedAddress,
    ]);
    await renderScreen();
    await fireEvent.changeText(field('Street address'), 'House 5, Road 2');
    await moveMapTo(23.8, 90.4);

    await waitFor(() => expect(field('City')).toHaveDisplayValue('Dhaka'));
    expect(field('Street address')).toHaveDisplayValue('House 5, Road 2');
  });

  it('ignores the map settling before the shopper touches it', async () => {
    await renderScreen();
    await fireEvent(screen.getByTestId('address-map'), 'regionChangeComplete', {
      latitude: 23.81,
      longitude: 90.41,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
    expect(geocode).not.toHaveBeenCalled();
  });

  it('moves the map to the device location', async () => {
    permission.mockResolvedValue({ status: 'granted' } as Location.LocationPermissionResponse);
    position.mockResolvedValue({
      coords: { latitude: 23.79, longitude: 90.4 },
    } as Location.LocationObject);
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Use my location' }));
    await waitFor(() =>
      expect(mockAnimate).toHaveBeenCalledWith(
        expect.objectContaining({ latitude: 23.79, longitude: 90.4 }),
      ),
    );
  });

  it('explains when location is off', async () => {
    permission.mockResolvedValue({ status: 'denied' } as Location.LocationPermissionResponse);
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Use my location' }));
    expect(
      await screen.findByText('Location is off. Move the map or type the address instead.'),
    ).toBeOnTheScreen();
    expect(mockAnimate).not.toHaveBeenCalled();
  });

  it('says when the server refuses the address', async () => {
    addMock.mockRejectedValue(new AddressError('invalid_address'));
    await renderScreen();
    await fireEvent.changeText(field('Street address'), '12 Market Street');
    await fireEvent.changeText(field('City'), 'Dhaka');
    await save();
    expect(
      await screen.findByText('Some details look wrong. Check them and try again.'),
    ).toBeOnTheScreen();
    expect(mockBack).not.toHaveBeenCalled();
  });
});

describe('AddAddressScreen editing (FC-32)', () => {
  const work: Address = {
    ...stored,
    id: '00000000-0000-4000-8000-0000000000b1',
    label: 'Work',
    line1: '7 Mill Lane',
    line2: 'Floor 3',
    lat: 23.81,
    lng: 90.41,
    isDefault: false,
  };

  /** Presses the Alert button called `text` that the last Alert.alert offered. */
  function pressAlertButton(alert: jest.SpyInstance, text: string) {
    const buttons = alert.mock.calls.at(-1)?.[2] as AlertButton[] | undefined;
    buttons?.find((b) => b.text === text)?.onPress?.();
  }

  it('starts from the address, and saves the edit with its pin', async () => {
    jest.mocked(updateAddress).mockResolvedValue({ ...work, line1: '8 Mill Lane' });
    await renderScreen(work);
    expect(field('Street address')).toHaveDisplayValue('7 Mill Lane');
    expect(screen.queryByText('Make this my default address')).not.toBeOnTheScreen();

    await fireEvent.changeText(field('Street address'), '8 Mill Lane');
    await save();

    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(updateAddress).toHaveBeenCalledWith({}, work.id, {
      label: 'Work',
      line1: '8 Mill Lane',
      line2: 'Floor 3',
      city: 'Dhaka',
      pin: { lat: 23.81, lng: 90.41 },
    });
    expect(addMock).not.toHaveBeenCalled();
    expect(useToastStore.getState().queue[0]?.message).toBe('Address updated');
  });

  it('deletes after asking, then goes back', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.mocked(deleteAddress).mockResolvedValue(undefined);
    await renderScreen(work);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete address' }));
    expect(alert).toHaveBeenCalledWith(
      'Delete Work?',
      'Orders already placed keep this address.',
      expect.any(Array),
    );
    expect(deleteAddress).not.toHaveBeenCalled();

    pressAlertButton(alert, 'Delete address');
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(deleteAddress).toHaveBeenCalledWith({}, work.id);
    expect(useToastStore.getState().queue[0]?.message).toBe('Address deleted');
  });

  it('keeps the address when the shopper cancels', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await renderScreen(work);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete address' }));
    pressAlertButton(alert, 'Cancel');
    expect(deleteAddress).not.toHaveBeenCalled();
  });

  it('says when it cannot delete, and stays', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.mocked(deleteAddress).mockRejectedValue(new AddressError('unknown'));
    await renderScreen(work);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete address' }));
    pressAlertButton(alert, 'Delete address');
    expect(
      await screen.findByText("Couldn't delete the address. Check your connection and try again."),
    ).toBeOnTheScreen();
    expect(mockBack).not.toHaveBeenCalled();
  });
});
