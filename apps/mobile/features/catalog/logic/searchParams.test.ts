import { parseSearchParams, resultCount } from './searchParams';

describe('parseSearchParams', () => {
  it('reads filters from the route', () => {
    expect(parseSearchParams({ q: ' oat ', category: 'drinks', sort: 'price_asc' })).toEqual({
      q: 'oat',
      category: 'drinks',
      sort: 'price_asc',
    });
  });

  it('defaults missing params', () => {
    expect(parseSearchParams({})).toEqual({ q: '', category: 'all', sort: 'popular' });
  });

  it('drops only the bad param', () => {
    expect(parseSearchParams({ q: 'x'.repeat(61), category: 'bakery', sort: 'cheapest' })).toEqual({
      q: '',
      category: 'bakery',
      sort: 'popular',
    });
  });

  it('takes the first of a repeated param', () => {
    expect(parseSearchParams({ category: ['bakery', 'drinks'] }).category).toBe('bakery');
  });
});

describe('resultCount', () => {
  it('pluralises', () => {
    expect(resultCount(1)).toBe('1 result');
    expect(resultCount(24)).toBe('24 results');
  });
});
