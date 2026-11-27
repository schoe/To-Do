import { listColor } from './list-colors';

describe('listColor', () => {
  it('uses hex colors as-is', () => {
    expect(listColor('#F8DDF7')).toBe('#F8DDF7');
  });

  it('maps palette tokens to design variables', () => {
    expect(listColor('pink')).toBe('var(--list-pink, var(--color-surface))');
  });

  it('falls back to the surface color', () => {
    expect(listColor(null)).toBe('var(--color-surface)');
    expect(listColor('')).toBe('var(--color-surface)');
  });
});
