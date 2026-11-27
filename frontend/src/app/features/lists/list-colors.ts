/** Colors offered when creating or editing a list (taken from the design). */
export const LIST_PALETTE: readonly { value: string; label: string }[] = [
  { value: '#F8DDF7', label: 'Lilac' },
  { value: '#B4C4FF', label: 'Periwinkle' },
  { value: '#FFF38A', label: 'Yellow' },
  { value: '#4CAF7D', label: 'Green' },
  { value: '#FFC2F2', label: 'Pink' },
  { value: '#CFF2E5', label: 'Mint' },
  { value: '#FFD8B5', label: 'Peach' },
  { value: '#E3E7F2', label: 'Gray' },
];

/**
 * CSS color for a list. The API allows a hex value ("#F8DDF7") or a palette token ("pink"),
 * which maps to the `--list-<token>` design variable.
 */
export function listColor(color: string | null | undefined): string {
  if (!color) {
    return 'var(--color-surface)';
  }
  return color.startsWith('#') ? color : `var(--list-${color}, var(--color-surface))`;
}
