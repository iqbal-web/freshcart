import * as Sentry from '@sentry/react-native';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SessionProvider, useSession } from './session';

import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

jest.mock('@/lib/supabase', () => ({ supabase: { auth: {} } }));
jest.mock('@sentry/react-native', () => ({ setUser: jest.fn() }));

type Listener = (event: AuthChangeEvent, session: Session | null) => void;

function fakeAuth() {
  let listener: Listener = () => undefined;
  const unsubscribe = jest.fn();
  const auth = {
    onAuthStateChange: jest.fn((cb: Listener) => {
      listener = cb;
      return { data: { subscription: { id: '1', callback: cb, unsubscribe } } };
    }),
  };
  return { auth, unsubscribe, emit: (e: AuthChangeEvent, s: Session | null) => listener(e, s) };
}

function Status() {
  const { status } = useSession();
  return <Text>{status}</Text>;
}

const session = { user: { id: 'user-1', email: 'riya@example.com' } } as Session;

describe('SessionProvider', () => {
  it('starts loading, then follows Supabase auth events', async () => {
    const { auth, emit } = fakeAuth();
    await render(
      <SessionProvider auth={auth as never}>
        <Status />
      </SessionProvider>,
    );
    expect(screen.getByText('loading')).toBeOnTheScreen();

    await act(() => emit('INITIAL_SESSION', null));
    expect(screen.getByText('signedOut')).toBeOnTheScreen();

    await act(() => emit('SIGNED_IN', session));
    expect(screen.getByText('signedIn')).toBeOnTheScreen();

    await act(() => emit('SIGNED_OUT', null));
    expect(screen.getByText('signedOut')).toBeOnTheScreen();
  });

  it('tells Sentry only the user id', async () => {
    const { auth, emit } = fakeAuth();
    await render(<SessionProvider auth={auth as never}>{null}</SessionProvider>);

    await act(() => emit('SIGNED_IN', session));
    expect(Sentry.setUser).toHaveBeenLastCalledWith({ id: 'user-1' });

    await act(() => emit('SIGNED_OUT', null));
    expect(Sentry.setUser).toHaveBeenLastCalledWith(null);
  });

  it('unsubscribes on unmount', async () => {
    const { auth, unsubscribe } = fakeAuth();
    const view = await render(<SessionProvider auth={auth as never}>{null}</SessionProvider>);
    await view.unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });
});
