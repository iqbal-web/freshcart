import postcss from 'postcss';
import tailwindcss from 'tailwindcss';

import preset from './tailwindPreset';

async function generate(classes: string[]): Promise<string> {
  const result = await postcss([
    tailwindcss({ presets: [preset], content: [{ raw: classes.join(' '), extension: 'html' }] }),
  ]).process('@tailwind base; @tailwind utilities;', { from: undefined });
  return result.css;
}

describe('tailwind preset', () => {
  it('declares light colour variables on :root and dark ones for the dark scheme', async () => {
    const css = await generate([]);
    expect(css).toContain('--fc-brand: 15 122 61');
    expect(css).toMatch(
      /@media \(prefers-color-scheme: dark\)\s*{\s*:root\s*{[^}]*--fc-brand: 63 194 116/,
    );
  });

  it('generates token utilities with alpha support', async () => {
    const css = await generate(['bg-surface-soft', 'text-ink-muted', 'bg-brand/50']);
    expect(css).toContain(
      'background-color: rgb(var(--fc-surface-soft) / var(--tw-bg-opacity, 1))',
    );
    expect(css).toContain('color: rgb(var(--fc-ink-muted) / var(--tw-text-opacity, 1))');
    expect(css).toContain('background-color: rgb(var(--fc-brand) / 0.5)');
  });

  it('maps the type scale with line height and weight', async () => {
    const css = await generate(['text-headline']);
    expect(css).toMatch(/font-size: 19px;\s*line-height: 24px;\s*font-weight: 800/);
  });

  it('exposes spacing, radius and touch-target tokens', async () => {
    const css = await generate([
      'p-4',
      'px-gutter',
      'rounded-xl',
      'min-h-touch',
      'h-button-lg',
      'h-icon-sm',
      'min-w-badge',
    ]);
    expect(css).toContain('padding: 16px');
    expect(css).toMatch(/padding-left: 16px;\s*padding-right: 16px/);
    expect(css).toContain('border-radius: 20px');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('height: 54px');
    expect(css).toContain('height: 36px');
    expect(css).toContain('min-width: 18px');
  });

  it('does not generate values outside the tokens', async () => {
    const css = await generate(['p-7', 'text-red-500', 'bg-white', 'rounded-3xl', 'text-2xl']);
    expect(css).not.toMatch(/\.p-7|\.text-red-500|\.bg-white|\.rounded-3xl|\.text-2xl/);
  });
});
