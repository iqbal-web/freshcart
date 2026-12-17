/**
 * Placing an order (FC-25, docs/04 place-order). The Edge Function does the work; this checks
 * what goes in and what comes back, and turns every failure into an `AppError`.
 * Send the same `requestId` when retrying: the server then returns the order it already placed.
 */
import {
  PlaceOrderError,
  type PlaceOrderErrorCode,
  PlaceOrderInput,
  PlaceOrderResult,
} from '@freshcart/types';
import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from '@supabase/supabase-js';

import { AppError } from './errors';

import type { FreshCartClient } from './supabase';

export type PlaceOrderFailure = AppError<PlaceOrderErrorCode | 'network'>;

/** What FunctionsHttpError keeps as `context`: the fetch Response, read without DOM types. */
type HttpContext = { status: number; json(): Promise<unknown> };

const isHttpContext = (value: unknown): value is HttpContext =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as HttpContext).status === 'number' &&
  typeof (value as HttpContext).json === 'function';

async function fromHttpError(error: FunctionsHttpError): Promise<PlaceOrderFailure> {
  const response: unknown = error.context;
  const status = isHttpContext(response) ? response.status : 0;
  let body: unknown = null;
  if (isHttpContext(response)) {
    try {
      body = await response.json();
    } catch {
      body = null;
    }
  }
  const parsed = PlaceOrderError.safeParse(body);
  const code = parsed.success ? parsed.data.code : 'unknown';
  return new AppError(code, {
    retryable: status >= 500,
    items: parsed.success ? (parsed.data.items ?? []) : [],
    cause: error,
  });
}

/** Places the shopper's cart as an order. Throws a `PlaceOrderFailure`. */
export async function placeOrder(
  client: FreshCartClient,
  input: PlaceOrderInput,
): Promise<PlaceOrderResult> {
  const body = PlaceOrderInput.safeParse(input);
  if (!body.success) throw new AppError('validation', { cause: body.error });

  const { data, error } = await client.functions.invoke<unknown>('place-order', {
    body: body.data,
  });
  if (error) {
    if (error instanceof FunctionsHttpError) throw await fromHttpError(error);
    if (error instanceof FunctionsFetchError || error instanceof FunctionsRelayError) {
      throw new AppError('network', { retryable: true, cause: error });
    }
    throw new AppError('unknown', { retryable: true, cause: error });
  }

  const result = PlaceOrderResult.safeParse(data);
  if (!result.success) throw new AppError('unknown', { cause: result.error });
  return result.data;
}
