import { AA, checkContrast, contrastRatio, relativeLuminance } from './contrast';

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
  });

  it('does not depend on argument order', () => {
    expect(contrastRatio('#0F7A3D', '#FFFFFF')).toBe(contrastRatio('#FFFFFF', '#0F7A3D'));
  });

  it('rejects malformed colours', () => {
    expect(() => relativeLuminance('#12')).toThrow('#RRGGBB');
  });
});

describe('design token contrast', () => {
  it.each(checkContrast().map((r) => [`${r.scheme}: ${r.fg} on ${r.bg}`, r] as const))(
    '%s meets WCAG AA',
    (_name, result) => {
      expect(result.ratio).toBeGreaterThanOrEqual(result.min);
    },
  );

  it('flags a pair that falls below the threshold', () => {
    const [result] = checkContrast([{ fg: 'line', bg: 'surface', min: AA.nonText, use: 'probe' }]);
    expect(result?.passes).toBe(false);
  });
});
