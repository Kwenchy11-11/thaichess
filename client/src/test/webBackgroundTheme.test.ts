import { describe, expect, it } from 'vitest';
import {
  applyWebBackgroundTheme,
  customBackgroundTone,
  DEFAULT_WEB_BACKGROUND,
  normalizeHexColor,
  parseWebBackgroundSelection,
} from '../themes/backgrounds';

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
    expect(normalizeHexColor('nope')).toBeNull();
    expect(parseWebBackgroundSelection(JSON.stringify({ id: 'custom', customColor: '#AABBCC' }))).toEqual({
      id: 'custom',
      customColor: '#aabbcc',
    });
    expect(parseWebBackgroundSelection(JSON.stringify({ id: 'mint' })).id).toBe('mint');
  });

  it('picks light or dark tone for custom colors by luminance', () => {
    expect(customBackgroundTone('#f2e7d5')).toBe('light');
    expect(customBackgroundTone('#cfe3f5')).toBe('light');
    expect(customBackgroundTone('#1b2a3a')).toBe('dark');
    expect(customBackgroundTone('#000000')).toBe('dark');
  });

  it('applies preset and custom themes on the document root', () => {
    const root = document.createElement('div');

    applyWebBackgroundTheme({ id: 'mint', customColor: '#cfe3f5' }, root);
    expect(root.dataset.webBackground).toBe('mint');
    expect(root.style.getPropertyValue('--web-bg-custom')).toBe('');
    expect(root.dataset.webBgTone).toBeUndefined();

    applyWebBackgroundTheme({ id: 'custom', customColor: '#1B2A3A' }, root);
    expect(root.dataset.webBackground).toBe('custom');
    expect(root.style.getPropertyValue('--web-bg-custom')).toBe('#1b2a3a');
    expect(root.dataset.webBgTone).toBe('dark');

    applyWebBackgroundTheme({ id: 'dark', customColor: '#1B2A3A' }, root);
    expect(root.dataset.webBackground).toBe('dark');
    expect(root.style.getPropertyValue('--web-bg-custom')).toBe('');
    expect(root.dataset.webBgTone).toBeUndefined();
  });
});
