export type WebBackgroundThemeId = 'dark' | 'light' | 'paper' | 'mint' | 'sky' | 'blush' | 'custom';

export type WebBackgroundPresetId = Exclude<WebBackgroundThemeId, 'custom'>;

export type WebBackgroundTone = 'light' | 'dark';

export interface WebBackgroundSelection {
  id: WebBackgroundThemeId;
  customColor: string;
}

export const WEB_BACKGROUND_STORAGE_KEY = 'thaichess-web-background';
export const DEFAULT_CUSTOM_BACKGROUND_COLOR = '#cfe3f5';
export const DEFAULT_WEB_BACKGROUND: WebBackgroundSelection = {
  id: 'dark',
  customColor: DEFAULT_CUSTOM_BACKGROUND_COLOR,
};
export const WEB_BACKGROUND_PRESET_IDS: readonly WebBackgroundPresetId[] = ['dark', 'light', 'paper', 'mint', 'sky', 'blush'];
const WEB_BACKGROUND_IDS: readonly WebBackgroundThemeId[] = [...WEB_BACKGROUND_PRESET_IDS, 'custom'];

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

export function normalizeHexColor(input: string | null | undefined): string | null {
  if (!input) return null;
  let value = input.trim();
  if (!value.startsWith('#')) value = `#${value}`;
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    value = `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
  }
  return HEX_COLOR_PATTERN.test(value) ? value.toLowerCase() : null;
}

export function customBackgroundTone(hex: string): WebBackgroundTone {
  const value = normalizeHexColor(hex) ?? DEFAULT_CUSTOM_BACKGROUND_COLOR;
  const linear = (channel: number) => {
    const ratio = parseInt(value.slice(channel, channel + 2), 16) / 255;
    return ratio <= 0.03928 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * linear(1) + 0.7152 * linear(3) + 0.0722 * linear(5);
  return luminance >= 0.18 ? 'light' : 'dark';
}

export function parseWebBackgroundSelection(raw: string | null): WebBackgroundSelection {
  if (!raw) return DEFAULT_WEB_BACKGROUND;
  try {
    const parsed = JSON.parse(raw) as { id?: unknown; customColor?: unknown };
    const id = WEB_BACKGROUND_IDS.includes(parsed.id as WebBackgroundThemeId)
      ? (parsed.id as WebBackgroundThemeId)
      : DEFAULT_WEB_BACKGROUND.id;
    const customColor = normalizeHexColor(typeof parsed.customColor === 'string' ? parsed.customColor : null)
      ?? DEFAULT_WEB_BACKGROUND.customColor;
    return { id, customColor };
  } catch {
    return DEFAULT_WEB_BACKGROUND;
  }
}

export function getInitialWebBackgroundSelection(): WebBackgroundSelection {
  if (typeof window === 'undefined') return DEFAULT_WEB_BACKGROUND;
  return parseWebBackgroundSelection(window.localStorage.getItem(WEB_BACKGROUND_STORAGE_KEY));
}

export function applyWebBackgroundTheme(
  selection: WebBackgroundSelection,
  root: HTMLElement = document.documentElement,
) {
  root.dataset.webBackground = selection.id;

  if (selection.id === 'custom') {
    const color = normalizeHexColor(selection.customColor) ?? DEFAULT_CUSTOM_BACKGROUND_COLOR;
    root.style.setProperty('--web-bg-custom', color);
    root.dataset.webBgTone = customBackgroundTone(color);
    return;
  }

  root.style.removeProperty('--web-bg-custom');
  delete root.dataset.webBgTone;
}
