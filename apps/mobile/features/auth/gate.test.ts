import { type GateInput, HOME, resolveGate, WELCOME } from './gate';

const base: GateInput = {
  session: 'signedOut',
  hydrated: true,
  isGuest: false,
  inAuthGroup: false,
  returnTo: null,
};

describe('resolveGate', () => {
  it('waits until the session and the stored guest flag are known', () => {
    expect(resolveGate({ ...base, session: 'loading' })).toEqual({ kind: 'wait' });
    expect(resolveGate({ ...base, hydrated: false })).toEqual({ kind: 'wait' });
  });

  it('sends a first-time visitor to Welcome', () => {
    expect(resolveGate(base)).toEqual({ kind: 'redirect', to: WELCOME });
  });

  it('keeps a signed-out visitor on the auth screens', () => {
    expect(resolveGate({ ...base, inAuthGroup: true })).toEqual({ kind: 'stay' });
  });

  it('lets a guest browse, and open sign-in', () => {
    expect(resolveGate({ ...base, isGuest: true })).toEqual({ kind: 'stay' });
    expect(resolveGate({ ...base, isGuest: true, inAuthGroup: true })).toEqual({ kind: 'stay' });
  });

  it('sends a user who just signed in to Home', () => {
    expect(resolveGate({ ...base, session: 'signedIn', inAuthGroup: true })).toEqual({
      kind: 'redirect',
      to: HOME,
    });
  });

  it('returns a user who signed in from a gate to where they were', () => {
    expect(resolveGate({ ...base, session: 'signedIn', inAuthGroup: true, returnTo: '/' })).toEqual(
      { kind: 'redirect', to: '/' },
    );
    expect(
      resolveGate({
        ...base,
        session: 'signedIn',
        inAuthGroup: true,
        returnTo: { pathname: '/', params: { from: 'checkout' } },
      }),
    ).toEqual({ kind: 'redirect', to: { pathname: '/', params: { from: 'checkout' } } });
  });

  it('leaves a signed-in user alone outside the auth screens', () => {
    expect(resolveGate({ ...base, session: 'signedIn' })).toEqual({ kind: 'stay' });
  });
});
