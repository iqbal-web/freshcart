/** Store currency. Prices are stored and computed as integer cents (ADR-006). */
export const CURRENCY = 'USD';

/** Products with this many units or fewer show "Only N left" (docs/01-prd.md US-10). */
export const LOW_STOCK_THRESHOLD = 6;

export type MoneyFormatOptions = {
  /** BCP 47 locale, e.g. `en-US` or `bn-BD`. Defaults to `en-US`. */
  locale?: string;
  currency?: string;
};

const formatters = new Map<string, Intl.NumberFormat>();

function getFormatter(locale: string, currency: string): Intl.NumberFormat {
  const key = `${locale}|${currency}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: 'currency', currency });
    formatters.set(key, formatter);
  }
  return formatter;
}

/**
 * Formats integer cents for display, e.g. `formatMoney(420)` → `$4.20`.
 * The only place money becomes a string; everything upstream stays in cents.
 * @throws if `cents` is not an integer, which would mean a float leaked into money math.
 */
export function formatMoney(cents: number, options: MoneyFormatOptions = {}): string {
  if (!Number.isInteger(cents)) {
    throw new RangeError(`formatMoney expects integer cents, got ${cents}`);
  }
  const { locale = 'en-US', currency = CURRENCY } = options;
  return getFormatter(locale, currency).format(cents / 100);
}

/** True when stock is low enough to warn but not sold out. */
export function isLowStock(stockQty: number): boolean {
  return stockQty > 0 && stockQty <= LOW_STOCK_THRESHOLD;
}
