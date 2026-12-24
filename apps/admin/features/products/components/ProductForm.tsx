'use client';

import { productImageProblem } from '@freshcart/api';
import { PRODUCT_IMAGE_TYPES, type AdminProduct, type Category } from '@freshcart/types';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { useSaveProduct } from '../hooks/useSaveProduct';
import {
  FIELDS,
  formValuesFrom,
  productErrorMessage,
  readProductForm,
  type FieldErrors,
  type ProductField,
} from '../logic/form';

const fieldClass =
  'h-button-md w-full rounded-md border border-line bg-surface px-3 text-body text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand aria-[invalid=true]:border-danger';
const primary =
  'min-h-touch rounded-md bg-brand px-4 text-label font-semibold text-on-brand disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

const fieldId = (field: ProductField | 'image') => `product-${field}`;

type Props = { product: AdminProduct | null; categories: Category[] };

/**
 * Add or edit a product (FC-37, ADR-051): its details, whether the shop shows it, and its photo.
 * Wrong fields are marked, explained and the first one focused; nothing is sent until all
 * check out. Photos are checked for type and size before upload.
 */
export function ProductForm({ product, categories }: Props) {
  const router = useRouter();
  const [values, setValues] = useState(() => formValuesFrom(product));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [image, setImage] = useState<File | null>(null);
  const [imageError, setImageError] = useState('');
  const [formError, setFormError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const save = useSaveProduct(product);

  // The chosen photo's preview URL is released when replaced and when the form goes away.
  const previewRef = useRef<string | null>(null);
  const showPreview = (file: File | null) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = file ? URL.createObjectURL(file) : null;
    setPreview(previewRef.current);
  };
  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  const set = <K extends ProductField>(field: K, value: (typeof values)[K]) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const focusField = (field: ProductField | 'image') =>
    formRef.current?.querySelector<HTMLElement>(`#${fieldId(field)}`)?.focus();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    const read = readProductForm(values);
    if (!read.ok) {
      setErrors(read.errors);
      const first = FIELDS.find((field) => read.errors[field]);
      if (first) focusField(first);
      return;
    }
    if (imageError) {
      focusField('image');
      return;
    }
    save.mutate(
      { input: read.input, image },
      {
        onSuccess: ({ id, imageError: failed }) => {
          if (failed) {
            setImage(null);
            showPreview(null);
            setFormError(`Details saved. ${productErrorMessage(failed.code)}`);
            if (!product) router.replace(`/products/${id}`);
            return;
          }
          router.push(`/products?saved=${id}`);
          router.refresh();
        },
        onError: (error) => setFormError(productErrorMessage(error.code)),
      },
    );
  };

  const shownImage = preview ?? product?.imageUrl ?? null;
  const title = product ? `Edit ${product.name}` : 'Add a product';

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="flex max-w-content flex-col gap-6"
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-title text-ink">{title}</h1>
        {product ? (
          <p className="text-caption text-ink-muted">Shop address: /product/{product.slug}</p>
        ) : (
          <p className="text-body text-ink-muted">
            New products start with 0 in stock. Set their stock in Inventory.
          </p>
        )}
      </div>

      {formError ? (
        <p
          role="alert"
          className="rounded-md border border-danger bg-surface p-3 text-body text-danger"
        >
          {formError}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Field field="name" label="Name" error={errors.name}>
          <input
            id={fieldId('name')}
            value={values.name}
            onChange={(e) => set('name', e.target.value)}
            maxLength={120}
            {...invalid('name', errors)}
            className={fieldClass}
          />
        </Field>
        <Field field="categoryId" label="Category" error={errors.categoryId}>
          <select
            id={fieldId('categoryId')}
            value={values.categoryId}
            onChange={(e) => set('categoryId', e.target.value)}
            {...invalid('categoryId', errors)}
            className={fieldClass}
          >
            <option value="">Choose a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field field="unit" label="Unit" hint="Like 1 kg, 500 ml or 6 pack." error={errors.unit}>
          <input
            id={fieldId('unit')}
            value={values.unit}
            onChange={(e) => set('unit', e.target.value)}
            {...invalid('unit', errors, 'unit')}
            className={fieldClass}
          />
        </Field>
        <Field field="price" label="Price ($)" hint="Like 2.49." error={errors.price}>
          <input
            id={fieldId('price')}
            inputMode="decimal"
            value={values.price}
            onChange={(e) => set('price', e.target.value)}
            {...invalid('price', errors, 'price')}
            className={fieldClass}
          />
        </Field>
        <Field
          field="compareAt"
          label="Was-price ($), optional"
          hint="Shows the product as a deal. Must be higher than the price."
          error={errors.compareAt}
        >
          <input
            id={fieldId('compareAt')}
            inputMode="decimal"
            value={values.compareAt}
            onChange={(e) => set('compareAt', e.target.value)}
            {...invalid('compareAt', errors, 'compareAt')}
            className={fieldClass}
          />
        </Field>
      </div>

      <Field field="description" label="Description, optional" error={errors.description}>
        <textarea
          id={fieldId('description')}
          value={values.description}
          onChange={(e) => set('description', e.target.value)}
          rows={4}
          {...invalid('description', errors)}
          className={`${fieldClass} h-auto py-2`}
        />
      </Field>

      <div className="flex flex-col gap-1">
        <div className="flex min-h-touch items-center gap-3">
          <input
            id={fieldId('isActive')}
            type="checkbox"
            checked={values.isActive}
            onChange={(e) => set('isActive', e.target.checked)}
            aria-describedby="product-isActive-hint"
            className="size-6 accent-brand"
          />
          <label htmlFor={fieldId('isActive')} className="text-label text-ink">
            Show in the shop
          </label>
        </div>
        <p id="product-isActive-hint" className="text-caption text-ink-muted">
          Hidden products cannot be found or bought, and stay in past orders. Products are hidden
          rather than deleted.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={fieldId('image')} className="text-label text-ink">
          Photo, optional
        </label>
        <p id="product-image-hint" className="text-caption text-ink-muted">
          JPEG, PNG or WebP, up to 2 MB. Choosing one replaces the current photo when you save.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex size-avatar items-center justify-center overflow-hidden rounded-md bg-surface-soft">
            {shownImage ? (
              <Image
                src={shownImage}
                alt={
                  preview ? 'Chosen photo' : `Current photo of ${product?.name ?? 'the product'}`
                }
                width={112}
                height={112}
                unoptimized={preview !== null}
                className="size-full object-cover"
              />
            ) : (
              <span className="text-caption text-ink-muted">No photo</span>
            )}
          </div>
          <input
            id={fieldId('image')}
            type="file"
            accept={PRODUCT_IMAGE_TYPES.join(',')}
            aria-invalid={imageError ? true : undefined}
            aria-describedby={
              imageError ? 'product-image-error product-image-hint' : 'product-image-hint'
            }
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              const problem = file ? productImageProblem(file) : null;
              setImageError(problem ? productErrorMessage(problem) : '');
              setImage(problem ? null : file);
              showPreview(problem ? null : file);
            }}
            className="text-body text-ink file:mr-3 file:min-h-touch file:rounded-md file:border file:border-line file:bg-surface-soft file:px-3 file:text-label file:text-ink"
          />
        </div>
        {imageError ? (
          <p id="product-image-error" className="text-caption text-danger">
            {imageError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={save.isPending} className={primary}>
          {save.isPending ? 'Saving…' : product ? 'Save changes' : 'Add product'}
        </button>
        <Link
          href="/products"
          className="flex min-h-touch items-center rounded-md px-4 text-label text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

/** aria-invalid and aria-describedby for a field, its hint and its error. */
function invalid(field: ProductField, errors: FieldErrors, hint?: ProductField) {
  const describedBy = [
    errors[field] ? `${fieldId(field)}-error` : null,
    hint ? `${fieldId(hint)}-hint` : null,
  ]
    .filter(Boolean)
    .join(' ');
  return {
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': describedBy || undefined,
  };
}

function Field({
  field,
  label,
  hint,
  error,
  children,
}: {
  field: ProductField;
  label: string;
  hint?: string;
  error: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={fieldId(field)} className="text-label text-ink">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${fieldId(field)}-hint`} className="text-caption text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${fieldId(field)}-error`} className="text-caption text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
