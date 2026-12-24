import { addManyOutcome } from './addMany';

describe('addManyOutcome', () => {
  const id = (n: number) => `00000000-0000-4000-8000-00000000001${n}`;

  it('counts the units added and names what had no stock', () => {
    expect(
      addManyOutcome({
        added: [
          { productId: id(1), qty: 2 },
          { productId: id(2), qty: 3 },
        ],
        unavailable: [{ productId: id(3), name: 'Avocado' }],
      }),
    ).toEqual({ kind: 'added', count: 5, missing: ['Avocado'] });
  });

  it('says when nothing could be added', () => {
    expect(
      addManyOutcome({ added: [], unavailable: [{ productId: id(3), name: 'Avocado' }] }),
    ).toEqual({ kind: 'noneAvailable', missing: ['Avocado'] });
  });

  it('says when the cart already holds everything', () => {
    expect(addManyOutcome({ added: [], unavailable: [] })).toEqual({ kind: 'alreadyInCart' });
  });
});
