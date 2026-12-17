import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from '@supabase/supabase-js';

import type { PlaceOrderInput } from '@freshcart/types';

import { AppError } from './errors';
import { placeOrder } from './orders';

import type { FreshCartClient } from './supabase';

const ADDRESS = '00000000-0000-4000-8000-0000000000a1';
const SLOT = '00000000-0000-4000-8000-0000000000b1';
const REQUEST = '00000000-0000-4000-8000-0000000000c1';
const ORDER = '00000000-0000-4000-8000-0000000000d1';

const input: PlaceOrderInput = {
  addressId: ADDRESS,
  slotId: SLOT,
  payMethod: 'cash',
  requestId: REQUEST,
  coupon: ' fresh10 ',
};

function fakeClient(result: { data: unknown; error: unknown }) {
  const invoke = jest.fn().mockResolvedValue(result);
  return { client: { functions: { invoke } } as unknown as FreshCartClient, invoke };
}

/** A FunctionsHttpError around a response with `status` whose JSON body is `body` (a string: not JSON). */
const httpError = (status: number, body: unknown) =>
  new FunctionsHttpError({
    status,
    json: () =>
      typeof body === 'string' ? Promise.reject(new SyntaxError(body)) : Promise.resolve(body),
  });

async function failure(promise: Promise<unknown>): Promise<AppError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
  throw new Error('expected placeOrder to fail');
}

describe('placeOrder', () => {
  it('sends the checked input to place-order and returns the order', async () => {
    const { client, invoke } = fakeClient({
      data: { orderId: ORDER, orderNumber: 'FC-1042', totalCents: 1199, clientSecret: null },
      error: null,
    });
    const order = await placeOrder(client, input);

    expect(invoke).toHaveBeenCalledWith('place-order', {
      body: { ...input, coupon: 'FRESH10' },
    });
    expect(order).toEqual({
      orderId: ORDER,
      orderNumber: 'FC-1042',
      totalCents: 1199,
      clientSecret: null,
    });
  });

  it('refuses bad input before any request', async () => {
    const { client, invoke } = fakeClient({ data: null, error: null });
    const error = await failure(placeOrder(client, { ...input, requestId: 'again' }));
    expect(error.code).toBe('validation');
    expect(invoke).not.toHaveBeenCalled();
  });

  it('reads a 409 body: the code, and the products out of stock', async () => {
    const { client } = fakeClient({
      data: null,
      error: httpError(409, { code: 'out_of_stock', items: ['Milk'] }),
    });
    const error = await failure(placeOrder(client, input));
    expect([error.code, error.items, error.retryable]).toEqual(['out_of_stock', ['Milk'], false]);
  });

  it('treats a 5xx as retryable and an unreadable 4xx as unknown', async () => {
    const server = await failure(placeOrder(fakeFor(httpError(500, { code: 'unknown' })), input));
    expect([server.code, server.retryable]).toEqual(['unknown', true]);

    const odd = await failure(placeOrder(fakeFor(httpError(418, 'teapot')), input));
    expect([odd.code, odd.retryable]).toEqual(['unknown', false]);
  });

  it('treats a request that may not have arrived as a retryable network error', async () => {
    for (const error of [new FunctionsFetchError('offline'), new FunctionsRelayError('relay')]) {
      const failed = await failure(placeOrder(fakeFor(error), input));
      expect([failed.code, failed.retryable]).toEqual(['network', true]);
    }
  });

  it('refuses a success body that is not a PlaceOrderResult', async () => {
    const { client } = fakeClient({ data: { orderId: 'nope' }, error: null });
    expect((await failure(placeOrder(client, input))).code).toBe('unknown');
  });
});

function fakeFor(error: unknown): FreshCartClient {
  return fakeClient({ data: null, error }).client;
}
