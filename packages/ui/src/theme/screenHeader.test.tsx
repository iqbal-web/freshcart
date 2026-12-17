import { typography } from '../tokens';

import { tabRootHeaderFor } from './screenHeader';

describe('tabRootHeaderFor', () => {
  it('uses a collapsing large title on iOS', () => {
    const header = tabRootHeaderFor('ios');
    expect(header.largeTitle).toBe(true);
    expect(header.titleAlign).toBe('center');
    expect(header.largeTitleStyle.fontSize).toBe(typography.display.fontSize);
  });

  it('uses a 22 pt left-aligned app bar on Android', () => {
    const header = tabRootHeaderFor('android');
    expect(header.largeTitle).toBe(false);
    expect(header.titleAlign).toBe('left');
    expect(header.titleStyle).toMatchObject({ fontSize: 22, fontWeight: '600' });
  });
});
