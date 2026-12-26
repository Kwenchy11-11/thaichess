import { describe, expect, it } from 'vitest';
import {
  applyWebBackgroundTheme,
  DEFAULT_WEB_BACKGROUND,
  normalizeHexColor,
  parseWebBackgroundSelection,
  resolveWebBackgroundTokens,
} from '../lib/webBackgroundTheme';

describe('webBackgroundTheme', () => {
  it('falls back to the original dark theme when nothing is stored', () => {
    expect(parseWebBackgroundSelection(null)).toEqual(DEFAULT_WEB_BACKGROUND);
    expect(DEFAULT_WEB_BACKGROUND.id).toBe('dark');
    expect(parseWebBackgroundSelection('not json')).toEqual(DEFAULT_WEB_BACKGROUND);
    expect(parseWebBackgroundSelection(JSON.stringify({ id: 'neon', customColor: 'nope' }))).toEqual(DEFAULT_WEB_BACKGROUND);
  });

  it('normalizes hex colors and keeps valid selections', () => {
    expect(normalizeHexColor('#CFE3F5')).toBe('#cfe3f5');
    expect(normalizeHexColor('abc')).toBe('#aabbcc');
    expect(normalizeHexColor('#12345')).toBeNull();
    expect(parseWebBackgroundSelection(JSON.stringify({ id: 'custom', customColor: '#AABBCC' }))).toEqual({
      id: 'custom',
      customColor: '#aabbcc',
    });
  });

  it('derives readable tokens for light and dark custom colors', () => {
    const light = resolveWebBackgroundTokens({ id: 'custom', customColor: '#f2e7d5' });
    expect(light.colorScheme).toBe('light');
    expect(light.isLight).toBe(true);
    expect(light.surface).toBe('#f2e7d5');

    const dark = resolveWebBackgroundTokens({ id: 'custom', customColor: '#1b2a3a' });
    expect(dark.colorScheme).toBe('dark');
    expect(dark.isLight).toBe(false);

    expect(resolveWebBackgroundTokens({ id: 'light', customColor: '#000000' }).isLight).toBe(true);
    expect(resolveWebBackgroundTokens({ id: 'pastel', customColor: '#000000' }).isLight).toBe(true);
    expect(resolveWebBackgroundTokens({ id: 'dark', customColor: '#000000' }).colorScheme).toBe('dark');
  });

  it('applies and clears CSS variables on the document root', () => {
    const root = document.createElement('div');

    applyWebBackgroundTheme({ id: 'pastel', customColor: '#cfe3f5' }, root);
    expect(root.dataset.webBackground).toBe('pastel');
    expect(root.style.getPropertyValue('--color-surface')).toBe(resolveWebBackgroundTokens({ id: 'pastel', customColor: '#cfe3f5' }).surface);
    expect(root.style.colorScheme).toBe('light');

    applyWebBackgroundTheme({ id: 'dark', customColor: '#cfe3f5' }, root);
    expect(root.dataset.webBackground).toBe('dark');
    expect(root.style.getPropertyValue('--color-surface')).toBe('');
    expect(root.style.getPropertyValue('--surface-noise-opacity')).toBe('');
    expect(root.style.colorScheme).toBe('');
  });
});
