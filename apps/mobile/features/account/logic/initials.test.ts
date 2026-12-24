import { initials } from './initials';

describe('initials', () => {
  it('takes the first letters of the first two names', () => {
    expect(initials('Riya Sen Gupta', 'riya@example.com')).toBe('RS');
  });

  it('uses one letter for one name', () => {
    expect(initials('  riya ', 'riya@example.com')).toBe('R');
  });

  it('falls back to the email without a name', () => {
    expect(initials(null, 'mo@example.com')).toBe('M');
    expect(initials('', 'mo@example.com')).toBe('M');
  });

  it('keeps non-Latin letters whole', () => {
    expect(initials('রিয়া সেন', 'riya@example.com')).toBe('রস');
  });
});
