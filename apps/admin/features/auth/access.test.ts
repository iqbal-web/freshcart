import { isAdmin, proxyRedirect, safeNext } from './access';

describe('proxyRedirect', () => {
  it('sends a signed-out visitor to sign in, remembering where they were going', () => {
    expect(proxyRedirect('/', false)).toBe('/sign-in');
    expect(proxyRedirect('/orders', false)).toBe('/sign-in?next=%2Forders');
  });

  it('lets a signed-out visitor open sign in', () => {
    expect(proxyRedirect('/sign-in', false)).toBeNull();
  });

  it('sends a signed-in user away from sign in, and lets them through elsewhere', () => {
    expect(proxyRedirect('/sign-in', true)).toBe('/');
    expect(proxyRedirect('/orders', true)).toBeNull();
    expect(proxyRedirect('/no-access', true)).toBeNull();
  });
});

describe('safeNext', () => {
  it('follows a path inside the admin', () => {
    expect(safeNext('/orders')).toBe('/orders');
  });

  it('never leaves the admin', () => {
    expect(safeNext('https://evil.example')).toBe('/');
    expect(safeNext('//evil.example')).toBe('/');
    expect(safeNext('')).toBe('/');
    expect(safeNext(undefined)).toBe('/');
  });
});

describe('isAdmin', () => {
  it('is true only for the admin role (US-63)', () => {
    expect(isAdmin('admin')).toBe(true);
    expect(isAdmin('shopper')).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });
});
