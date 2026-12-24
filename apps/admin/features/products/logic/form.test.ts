import { makeAdminProduct } from '../testing/factories';

import { centsToPriceText, formValuesFrom, productErrorMessage, readProductForm } from './form';

const CATEGORY = '77777777-0000-4000-8000-0000000000c1';

describe('centsToPriceText', () => {
  it('shows whole cents as a typed price', () => {
    expect(centsToPriceText(249)).toBe('2.49');
    expect(centsToPriceText(7)).toBe('0.07');
    expect(centsToPriceText(300)).toBe('3.00');
    expect(centsToPriceText(null)).toBe('');
  });
});

describe('formValuesFrom', () => {
  it('starts a new product empty and shown', () => {
    expect(formValuesFrom(null)).toEqual({
      name: '',
      categoryId: '',
      unit: '',
      price: '',
      compareAt: '',
      description: '',
      isActive: true,
    });
  });

  it('fills the form from a saved product', () => {
    const product = makeAdminProduct({
      compareAtCents: 299,
      description: 'Sweet.',
      isActive: false,
    });
    expect(formValuesFrom(product)).toMatchObject({
      price: '2.49',
      compareAt: '2.99',
      description: 'Sweet.',
      isActive: false,
      categoryId: product.categoryId,
    });
  });
});

describe('readProductForm', () => {
  const values = {
    name: 'Pears',
    categoryId: CATEGORY,
    unit: '1 kg',
    price: '2.49',
    compareAt: '',
    description: '',
    isActive: true,
  };

  it('gives what is saved', () => {
    expect(readProductForm(values)).toEqual({
      ok: true,
      input: {
        name: 'Pears',
        categoryId: CATEGORY,
        unit: '1 kg',
        priceCents: 249,
        compareAtCents: null,
        description: null,
        isActive: true,
      },
    });
  });

  it('says what is wrong with each field in words', () => {
    expect(readProductForm({ ...values, name: '', categoryId: '', price: '2,49' })).toEqual({
      ok: false,
      errors: {
        name: 'Enter the product name.',
        categoryId: 'Choose a category.',
        price: 'Enter a price like 2.49, up to 99999.99.',
      },
    });
    expect(readProductForm({ ...values, compareAt: '1.00' })).toEqual({
      ok: false,
      errors: { compareAt: 'The was-price must be higher than the price, or empty.' },
    });
  });
});

describe('productErrorMessage', () => {
  it('explains refusals', () => {
    expect(productErrorMessage('image_too_big')).toBe('Use a photo of 2 MB or less.');
    expect(productErrorMessage('not_admin')).toMatch(/Sign in again/);
    expect(productErrorMessage('unknown')).toMatch(/^Could not save/);
  });
});
