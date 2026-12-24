import { formatMoney } from '@freshcart/ui/format';
import Image from 'next/image';
import Link from 'next/link';

import type { AdminProduct } from '@freshcart/types';

const cell = 'border-b border-line px-3 py-2 align-middle';
const linkButton =
  'inline-flex min-h-touch items-center rounded-md px-3 text-label focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';

/**
 * Every product with its photo, price and whether the shop shows it (FC-37). Rendered on the
 * server: it changes only through the form, which comes back here when it saves.
 */
export function ProductList({
  products,
  savedId,
}: {
  products: AdminProduct[];
  /** The product just saved, to confirm it. */
  savedId: string | null;
}) {
  const saved = savedId ? products.find((p) => p.id === savedId) : undefined;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-title text-ink">Products</h1>
          <p className="text-body text-ink-muted">
            {products.length} products. Hidden ones stay here and in past orders.
          </p>
        </div>
        <Link href="/products/new" className={`${linkButton} bg-brand px-4 text-on-brand`}>
          Add product
        </Link>
      </div>
      <p
        role="status"
        className={saved ? 'rounded-md bg-surface-soft p-3 text-body text-ink' : 'sr-only'}
      >
        {saved ? `${saved.name} saved.` : ''}
      </p>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Products by name</caption>
          <thead className="sticky top-0 z-10 bg-surface-soft">
            <tr>
              <th scope="col" className={`${cell} text-label text-ink`}>
                <span className="sr-only">Photo</span>
              </th>
              <th scope="col" className={`${cell} text-label text-ink`}>
                Product
              </th>
              <th scope="col" className={`${cell} text-label text-ink`}>
                Category
              </th>
              <th scope="col" className={`${cell} text-right text-label text-ink`}>
                Price
              </th>
              <th scope="col" className={`${cell} text-label text-ink`}>
                In the shop
              </th>
              <th scope="col" className={`${cell} text-label text-ink`}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td className={cell}>
                  <div className="flex size-10 items-center justify-center overflow-hidden rounded-md bg-surface-soft">
                    {product.imageUrl ? (
                      <Image
                        src={product.imageUrl}
                        alt=""
                        width={80}
                        height={80}
                        className="size-full object-cover"
                      />
                    ) : null}
                  </div>
                </td>
                <th scope="row" className={`${cell} font-normal`}>
                  <span className="block text-label text-ink">{product.name}</span>
                  <span className="block text-caption text-ink-muted">{product.unit}</span>
                </th>
                <td className={`${cell} text-body text-ink`}>{product.categoryName}</td>
                <td className={`${cell} text-right text-body tabular-nums text-ink`}>
                  {formatMoney(product.priceCents)}
                  {product.compareAtCents !== null ? (
                    <span className="block text-caption text-ink-muted line-through">
                      <span className="sr-only">was </span>
                      {formatMoney(product.compareAtCents)}
                    </span>
                  ) : null}
                </td>
                <td
                  className={`${cell} text-body ${product.isActive ? 'text-ink' : 'text-ink-muted'}`}
                >
                  {product.isActive ? 'Shown' : 'Hidden'}
                </td>
                <td className={`${cell} text-right`}>
                  <Link
                    href={`/products/${product.id}`}
                    aria-label={`Edit ${product.name}`}
                    className={`${linkButton} text-ink underline`}
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
