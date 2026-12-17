import {
  canContinue,
  canEnter,
  checkoutReducer,
  type CheckoutEvent,
  type CheckoutState,
  firstIncompleteStep,
  INITIAL_CHECKOUT,
  isComplete,
} from './machine';

const ADDRESS = '00000000-0000-4000-8000-0000000000a1';
const SLOT = '00000000-0000-4000-8000-0000000000b1';
const DAY = '2026-12-18';

const run = (...events: CheckoutEvent[]): CheckoutState =>
  events.reduce(checkoutReducer, INITIAL_CHECKOUT);

const full = run(
  { type: 'chooseAddress', addressId: ADDRESS },
  { type: 'continue' },
  { type: 'chooseSlot', slotId: SLOT, day: DAY },
  { type: 'continue' },
  { type: 'choosePayment', payMethod: 'card' },
);

describe('checkout machine (US-30)', () => {
  it('starts on the address step with nothing chosen', () => {
    expect(INITIAL_CHECKOUT).toEqual({
      step: 'address',
      addressId: null,
      slotId: null,
      slotDay: null,
      payMethod: null,
    });
    expect(canContinue(INITIAL_CHECKOUT)).toBe(false);
  });

  it('cannot go to slot without an address', () => {
    expect(run({ type: 'continue' })).toBe(INITIAL_CHECKOUT);
    expect(run({ type: 'goTo', step: 'slot' })).toBe(INITIAL_CHECKOUT);
  });

  it('cannot go to payment without a slot', () => {
    const atSlot = run({ type: 'chooseAddress', addressId: ADDRESS }, { type: 'continue' });
    expect(atSlot.step).toBe('slot');
    expect(checkoutReducer(atSlot, { type: 'continue' })).toBe(atSlot);
    expect(checkoutReducer(atSlot, { type: 'goTo', step: 'payment' })).toBe(atSlot);
  });

  it('moves through the steps in order', () => {
    expect(full).toEqual({
      step: 'payment',
      addressId: ADDRESS,
      slotId: SLOT,
      slotDay: DAY,
      payMethod: 'card',
    });
    expect(isComplete(full)).toBe(true);
  });

  it('stays on the last step on continue', () => {
    expect(checkoutReducer(full, { type: 'continue' })).toBe(full);
  });

  it('keeps every choice on back', () => {
    const back = checkoutReducer(checkoutReducer(full, { type: 'back' }), { type: 'back' });
    expect(back).toEqual({ ...full, step: 'address' });
  });

  it('stays on the first step on back', () => {
    expect(checkoutReducer(INITIAL_CHECKOUT, { type: 'back' })).toBe(INITIAL_CHECKOUT);
  });

  it('jumps back and forward to steps that can open', () => {
    const atAddress = checkoutReducer(full, { type: 'goTo', step: 'address' });
    expect(atAddress.step).toBe('address');
    expect(checkoutReducer(atAddress, { type: 'goTo', step: 'payment' }).step).toBe('payment');
  });

  it('ignores a jump to the current step', () => {
    expect(checkoutReducer(full, { type: 'goTo', step: 'payment' })).toBe(full);
  });

  it('changes a choice, and returns the same state when it is the same choice', () => {
    expect(checkoutReducer(full, { type: 'choosePayment', payMethod: 'cash' }).payMethod).toBe(
      'cash',
    );
    expect(checkoutReducer(full, { type: 'choosePayment', payMethod: 'card' })).toBe(full);
    expect(checkoutReducer(full, { type: 'chooseAddress', addressId: ADDRESS })).toBe(full);
    expect(checkoutReducer(full, { type: 'chooseSlot', slotId: SLOT, day: DAY })).toBe(full);
    const otherSlot = '00000000-0000-4000-8000-0000000000b2';
    expect(
      checkoutReducer(full, { type: 'chooseSlot', slotId: otherSlot, day: '2026-12-19' }),
    ).toMatchObject({ slotId: otherSlot, slotDay: '2026-12-19' });
  });
});

describe('canEnter', () => {
  it('opens a step once every step before it is complete', () => {
    expect(canEnter(INITIAL_CHECKOUT, 'address')).toBe(true);
    expect(canEnter(INITIAL_CHECKOUT, 'slot')).toBe(false);
    expect(canEnter({ ...INITIAL_CHECKOUT, addressId: ADDRESS }, 'slot')).toBe(true);
    expect(canEnter({ ...INITIAL_CHECKOUT, addressId: ADDRESS }, 'payment')).toBe(false);
    expect(canEnter(full, 'payment')).toBe(true);
  });
});

describe('firstIncompleteStep', () => {
  it('is the first step still to do, or payment when all are done', () => {
    expect(firstIncompleteStep(INITIAL_CHECKOUT)).toBe('address');
    expect(firstIncompleteStep({ ...INITIAL_CHECKOUT, addressId: ADDRESS })).toBe('slot');
    expect(firstIncompleteStep({ ...full, payMethod: null })).toBe('payment');
    expect(firstIncompleteStep(full)).toBe('payment');
  });
});

describe('isComplete', () => {
  it('needs every choice', () => {
    expect(isComplete({ ...full, slotId: null })).toBe(false);
  });
});
