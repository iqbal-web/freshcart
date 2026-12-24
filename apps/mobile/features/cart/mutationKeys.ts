/**
 * Cart mutation keys. On their own so the network banner can count queued account writes
 * without importing the cart hooks.
 */
export const SET_CART_QTY = ['setCartQty'] as const;
/** Signed-in writes: the ones the offline queue holds, counts and replays (US-15). */
export const SET_ACCOUNT_CART_QTY = [...SET_CART_QTY, 'account'] as const;
export const SET_GUEST_CART_QTY = [...SET_CART_QTY, 'guest'] as const;
