import type { Address } from '@freshcart/types';

import { addressSummary, fromGeocode, pinOf, withDefault } from './addresses';

const address = (id: string, isDefault: boolean, line2: string | null = null): Address => ({
  id,
  label: id,
  line1: '12 Market Street',
  line2,
  city: 'Springfield',
  lat: null,
  lng: null,
  isDefault,
});

describe('withDefault', () => {
  it('makes one address the only default and keeps the order', () => {
    const list = [address('home', true), address('work', false), address('gym', false)];
    expect(withDefault(list, 'work').map((a) => [a.id, a.isDefault])).toEqual([
      ['home', false],
      ['work', true],
      ['gym', false],
    ]);
  });

  it('keeps untouched rows as they were', () => {
    const list = [address('home', true), address('work', false), address('gym', false)];
    const next = withDefault(list, 'work');
    expect(next[2]).toBe(list[2]);
  });
});

describe('addressSummary', () => {
  it('joins the street lines and city', () => {
    expect(addressSummary(address('work', false, 'Floor 3'))).toBe(
      '12 Market Street, Floor 3, Springfield',
    );
  });

  it('leaves out an empty second line', () => {
    expect(addressSummary(address('home', true))).toBe('12 Market Street, Springfield');
  });
});

describe('fromGeocode', () => {
  it('uses the number and street, and the city', () => {
    expect(
      fromGeocode({ streetNumber: '12', street: 'Market Street', name: 'Shop 4', city: 'Dhaka' }),
    ).toEqual({ line1: '12 Market Street', city: 'Dhaka' });
  });

  it('falls back to the place name and a wider area', () => {
    expect(fromGeocode({ name: 'Gulshan Avenue', subregion: 'Dhaka District' })).toEqual({
      line1: 'Gulshan Avenue',
      city: 'Dhaka District',
    });
  });

  it('returns nothing it does not know', () => {
    expect(fromGeocode({ street: null, city: '' })).toEqual({});
  });
});

describe('pinOf', () => {
  it('rounds the map centre to five decimals', () => {
    expect(pinOf({ latitude: 23.810331234, longitude: 90.412518999 })).toEqual({
      lat: 23.81033,
      lng: 90.41252,
    });
  });
});
