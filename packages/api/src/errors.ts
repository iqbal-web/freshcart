/**
 * The error every API call that follows docs/04 "Error handling contract" throws: a stable
 * `code` the UI translates (`errors.<code>`), and whether trying again can help.
 * `retryable` is true only when the request may not have reached the server (network) or the
 * server failed (5xx); a 4xx answer will not change on retry.
 */
export class AppError<C extends string = string> extends Error {
  readonly retryable: boolean;
  /** For out_of_stock: the names of the products that ran short. */
  readonly items: readonly string[];

  constructor(
    readonly code: C,
    options: { retryable?: boolean; items?: readonly string[]; cause?: unknown } = {},
  ) {
    super(`Request failed: ${code}`, { cause: options.cause });
    this.name = 'AppError';
    this.retryable = options.retryable ?? false;
    this.items = options.items ?? [];
  }
}

export const isAppError = (error: unknown): error is AppError => error instanceof AppError;
