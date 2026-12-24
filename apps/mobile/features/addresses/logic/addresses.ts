/** Pure address helpers (FC-22), shared by the Addresses screen and checkout (FC-23). */
import type { Address, Coordinates } from '@freshcart/types';

/**
 * Where the map opens before the shopper moves it or shares their location: central Dhaka, the
 * demo's delivery area. Close enough in to see streets.
 */
export const START_REGION = {
  latitude: 23.8103,
  longitude: 90.4125,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
} as const;

/** The parts of a reverse-geocode result (expo-location) that make an address. */
export type GeocodedPlace = {
  name?: string | null;
  streetNumber?: string | null;
  street?: string | null;
  district?: string | null;
  city?: string | null;
  subregion?: string | null;
  region?: string | null;
};

/**
 * Street and city for the form from the place under the pin. "12 Market Street" when there is
 * a number and street, else the place name; the city, else the nearest wider area.
 */
export function fromGeocode(place: GeocodedPlace): { line1?: string; city?: string } {
  const street = [place.streetNumber, place.street].filter(Boolean).join(' ');
  const line1 = street || place.name || undefined;
  const city = place.city || place.subregion || place.region || undefined;
  return { ...(line1 ? { line1 } : {}), ...(city ? { city } : {}) };
}

/** The pin from a map region, rounded to about 1 m so the database stores no false precision. */
export const pinOf = (region: { latitude: number; longitude: number }): Coordinates => ({
  lat: Math.round(region.latitude * 1e5) / 1e5,
  lng: Math.round(region.longitude * 1e5) / 1e5,
});

/** The list with `id` as the only default; order is kept so nothing jumps under the finger. */
export const withDefault = (list: readonly Address[], id: string): Address[] =>
  list.map((a) => (a.isDefault === (a.id === id) ? a : { ...a, isDefault: a.id === id }));

/** "12 Market Street, Floor 3, Springfield": the street lines and city, for one line of text. */
export const addressSummary = (a: Pick<Address, 'line1' | 'line2' | 'city'>): string =>
  [a.line1, a.line2, a.city].filter(Boolean).join(', ');
