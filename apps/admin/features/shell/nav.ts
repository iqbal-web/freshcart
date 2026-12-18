/** The admin's sections, in sidebar order (FC-34, docs/05 §8). */
export const NAV_ITEMS = [
  { href: '/', label: 'Overview' },
  { href: '/orders', label: 'Orders' },
  { href: '/inventory', label: 'Inventory' },
  { href: '/products', label: 'Products' },
] as const;

/** Whether `href` is the section the current page belongs to ("/orders/123" is in Orders). */
export function isCurrent(href: string, pathname: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
