import AsyncStorage from '@react-native-async-storage/async-storage';

import { draftFor, DRAFT_TTL_MS, isAwaitingPayment, useCheckoutDraft } from './draftStore';
import { INITIAL_CHECKOUT } from './logic/machine';

const RIYA = '00000000-0000-4000-8000-000000000003';
const SAM = '00000000-0000-4000-8000-000000000002';
const ADDRESS = '00000000-0000-4000-8000-0000000000a1';
const NOW = 1_800_000_000_000;

const KEY = 'freshcart.checkoutDraft';
const state = () => useCheckoutDraft.getState();

afterEach(async () => {
  state().clear();
  await AsyncStorage.clear();
});

describe('checkout draft (US-35)', () => {
  it('saves each step and choice for the shopper', async () => {
    state().send(RIYA, { type: 'chooseAddress', addressId: ADDRESS }, NOW);
    state().send(RIYA, { type: 'continue' }, NOW + 1000);

    expect(draftFor(state().draft, RIYA, NOW + 2000)).toEqual({
      ...INITIAL_CHECKOUT,
      step: 'slot',
      addressId: ADDRESS,
    });
    const stored = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as unknown;
    expect(stored).toMatchObject({
      state: { draft: { userId: RIYA, step: 'slot', addressId: ADDRESS, savedAt: NOW + 1000 } },
    });
  });

  it('restores the draft after a restart', async () => {
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify({
        state: {
          draft: {
            userId: RIYA,
            savedAt: NOW,
            step: 'payment',
            addressId: ADDRESS,
            slotId: '00000000-0000-4000-8000-0000000000b1',
            payMethod: 'cash',
          },
        },
        version: 0,
      }),
    );
    await useCheckoutDraft.persist.rehydrate();
    expect(draftFor(state().draft, RIYA, NOW).step).toBe('payment');
    expect(draftFor(state().draft, RIYA, NOW).payMethod).toBe('cash');
    // Saved before FC-24 kept slot days: the picker opens on today.
    expect(draftFor(state().draft, RIYA, NOW).slotDay).toBeNull();
  });

  it('drops a damaged or unknown saved draft', async () => {
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify({ state: { draft: { userId: RIYA, step: 'gift-wrap' } }, version: 0 }),
    );
    await useCheckoutDraft.persist.rehydrate();
    expect(state().draft).toBeNull();
  });

  it('starts fresh for another account on the same device', () => {
    state().send(RIYA, { type: 'chooseAddress', addressId: ADDRESS }, NOW);
    expect(draftFor(state().draft, SAM, NOW)).toBe(INITIAL_CHECKOUT);

    state().send(SAM, { type: 'choosePayment', payMethod: 'card' }, NOW);
    expect(state().draft).toMatchObject({ userId: SAM, addressId: null, payMethod: 'card' });
  });

  it('starts fresh after a day', () => {
    state().send(RIYA, { type: 'chooseAddress', addressId: ADDRESS }, NOW);
    expect(draftFor(state().draft, RIYA, NOW + DRAFT_TTL_MS).addressId).toBe(ADDRESS);
    expect(draftFor(state().draft, RIYA, NOW + DRAFT_TTL_MS + 1)).toBe(INITIAL_CHECKOUT);
  });

  it('does not save a refused step, so the draft keeps its age', () => {
    state().send(RIYA, { type: 'chooseAddress', addressId: ADDRESS }, NOW);
    state().send(RIYA, { type: 'goTo', step: 'payment' }, NOW + 5000);
    expect(state().draft).toMatchObject({ step: 'address', savedAt: NOW });
  });

  it('starts fresh when there is no draft', () => {
    expect(draftFor(null, RIYA)).toBe(INITIAL_CHECKOUT);
  });

  it('clears', () => {
    state().send(RIYA, { type: 'chooseAddress', addressId: ADDRESS }, NOW);
    state().clear();
    expect(state().draft).toBeNull();
  });
});

describe('place-order request id (FC-25)', () => {
  const ids = ['00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000e2'];
  const maker = () => {
    let n = 0;
    return () => ids[n++] ?? 'too-many';
  };

  it('makes one id per attempt and gives it back on every retry', () => {
    const make = maker();
    state().send(RIYA, { type: 'chooseAddress', addressId: ADDRESS }, NOW);
    expect(state().requestId(RIYA, NOW, make)).toBe(ids[0]);
    expect(state().requestId(RIYA, NOW + 1000, make)).toBe(ids[0]);
    // Choices made after a failed attempt keep it: that attempt placed nothing.
    state().send(RIYA, { type: 'back' }, NOW + 2000);
    expect(state().draft).toMatchObject({ requestId: ids[0] });
  });

  it('keeps the id across a restart', async () => {
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify({
        state: {
          draft: {
            ...INITIAL_CHECKOUT,
            userId: RIYA,
            savedAt: NOW,
            requestId: ids[0],
          },
        },
        version: 0,
      }),
    );
    await useCheckoutDraft.persist.rehydrate();
    expect(state().requestId(RIYA, NOW + 1000, maker())).toBe(ids[0]);
  });

  it('makes a new one for another account or after a placed order', () => {
    const make = maker();
    state().requestId(RIYA, NOW, make);
    expect(state().requestId(SAM, NOW, make)).toBe(ids[1]);
    expect(state().draft).toMatchObject({ userId: SAM, step: 'address' });

    state().clear();
    expect(state().requestId(SAM, NOW, maker())).toBe(ids[0]);
  });
});

describe('a card order waiting for payment (FC-26)', () => {
  const ID = '00000000-0000-4000-8000-0000000000e1';

  it('keeps the draft and its request id until it is paid', () => {
    state().send(RIYA, { type: 'chooseAddress', addressId: ADDRESS }, NOW);
    state().requestId(RIYA, NOW, () => ID);
    state().awaitPayment(RIYA, NOW + 1000);

    expect(isAwaitingPayment(state().draft, RIYA, NOW + 2000)).toBe(true);
    expect(state().requestId(RIYA, NOW + 2000, () => 'new')).toBe(ID);
    // Steps taken while waiting keep the order it waits for.
    state().send(RIYA, { type: 'back' }, NOW + 3000);
    expect(state().draft).toMatchObject({ requestId: ID, awaitingPayment: true });
  });

  it('belongs to its shopper and ends with the draft', () => {
    state().send(RIYA, { type: 'chooseAddress', addressId: ADDRESS }, NOW);
    state().awaitPayment(RIYA, NOW);
    expect(isAwaitingPayment(state().draft, SAM, NOW)).toBe(false);
    expect(isAwaitingPayment(state().draft, null, NOW)).toBe(false);
    expect(isAwaitingPayment(state().draft, RIYA, NOW + DRAFT_TTL_MS + 1)).toBe(false);
    state().clear();
    expect(isAwaitingPayment(state().draft, RIYA, NOW)).toBe(false);
  });

  it('marks nothing without a draft', () => {
    state().awaitPayment(RIYA, NOW);
    expect(state().draft).toBeNull();
  });
});
