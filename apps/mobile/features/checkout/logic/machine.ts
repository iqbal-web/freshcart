/**
 * Checkout as a typed state machine (FC-23, US-30): address → slot → payment. A step opens only
 * when every step before it is complete, Continue moves on only from a complete step, and Back
 * keeps every choice. Pure, so every transition is unit-tested (docs/07: 100% on the machine).
 *
 * Exiting checkout and placing the order are not events here: the first is navigation, the
 * second a server call (FC-25) that needs a complete state (`isComplete`).
 */
import { CheckoutStep, type PayMethod } from '@freshcart/types';

export { CheckoutStep };
/** The steps in order, from the shared schema the saved draft is checked with. */
export const CHECKOUT_STEPS = CheckoutStep.options;

export type CheckoutState = {
  step: CheckoutStep;
  addressId: string | null;
  slotId: string | null;
  /** The store day (YYYY-MM-DD) the chosen slot is on. */
  slotDay: string | null;
  payMethod: PayMethod | null;
};

export type CheckoutEvent =
  | { type: 'chooseAddress'; addressId: string }
  | { type: 'chooseSlot'; slotId: string; day: string }
  | { type: 'choosePayment'; payMethod: PayMethod }
  | { type: 'continue' }
  | { type: 'back' }
  /** Jump to a step, e.g. from the step indicator or a deep link; refused until it can open. */
  | { type: 'goTo'; step: CheckoutStep };

export const INITIAL_CHECKOUT: CheckoutState = {
  step: 'address',
  addressId: null,
  slotId: null,
  slotDay: null,
  payMethod: null,
};

/** Whether a step has what it needs. */
export function isStepComplete(state: CheckoutState, step: CheckoutStep): boolean {
  switch (step) {
    case 'address':
      return state.addressId !== null;
    case 'slot':
      return state.slotId !== null;
    case 'payment':
      return state.payMethod !== null;
  }
}

export const stepIndex = (step: CheckoutStep): number => CHECKOUT_STEPS.indexOf(step);

/** A step can open once every step before it is complete. */
export const canEnter = (state: CheckoutState, step: CheckoutStep): boolean =>
  CHECKOUT_STEPS.slice(0, stepIndex(step)).every((s) => isStepComplete(state, s));

/** The step to show when the shopper has not said: the first one still to do. */
export const firstIncompleteStep = (state: CheckoutState): CheckoutStep =>
  CHECKOUT_STEPS.find((s) => !isStepComplete(state, s)) ?? 'payment';

/** Continue is enabled (US-30). */
export const canContinue = (state: CheckoutState): boolean => isStepComplete(state, state.step);

/** Every choice made: ready to place the order. */
export const isComplete = (state: CheckoutState): boolean =>
  CHECKOUT_STEPS.every((s) => isStepComplete(state, s));

/** Returns `state` itself when an event changes nothing, so callers can skip a save. */
export function checkoutReducer(state: CheckoutState, event: CheckoutEvent): CheckoutState {
  switch (event.type) {
    case 'chooseAddress':
      return state.addressId === event.addressId ? state : { ...state, addressId: event.addressId };
    case 'chooseSlot':
      return state.slotId === event.slotId && state.slotDay === event.day
        ? state
        : { ...state, slotId: event.slotId, slotDay: event.day };
    case 'choosePayment':
      return state.payMethod === event.payMethod ? state : { ...state, payMethod: event.payMethod };
    case 'continue': {
      const next = CHECKOUT_STEPS[stepIndex(state.step) + 1];
      return next && canContinue(state) ? { ...state, step: next } : state;
    }
    case 'back': {
      const previous = CHECKOUT_STEPS[stepIndex(state.step) - 1];
      return previous ? { ...state, step: previous } : state;
    }
    case 'goTo':
      return event.step !== state.step && canEnter(state, event.step)
        ? { ...state, step: event.step }
        : state;
  }
}
