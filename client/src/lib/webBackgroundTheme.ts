export type WebBackgroundThemeId = 'dark' | 'light' | 'pastel' | 'custom';

export type WebBackgroundPresetId = Exclude<WebBackgroundThemeId, 'custom'>;

export interface WebBackgroundSelection {
  id: WebBackgroundThemeId;
  customColor: string;
}

export interface WebBackgroundTokens {
  surface: string;
  surfaceAlt: string;
  surfaceHover: string;
  text: string;
  textBright: string;
  textDim: string;
  accentText: string;
  gold: string;
  primaryLight: string;
  noiseOpacity: number;
  colorScheme: 'dark' | 'light';
  isLight: boolean;
}

export const WEB_BACKGROUND_STORAGE_KEY = 'thaichess-web-background';
export const DEFAULT_CUSTOM_BACKGROUND_COLOR = '#cfe3f5';
export const DEFAULT_WEB_BACKGROUND: WebBackgroundSelection = {
  id: 'dark',
  customColor: DEFAULT_CUSTOM_BACKGROUND_COLOR,
};
export const WEB_BACKGROUND_PRESET_IDS: readonly WebBackgroundPresetId[] = ['dark', 'light', 'pastel'];
const WEB_BACKGROUND_IDS: readonly WebBackgroundThemeId[] = ['dark', 'light', 'pastel', 'custom'];

const TOKEN_PROPERTIES = {
  surface: '--color-surface',
  surfaceAlt: '--color-surface-alt',
  surfaceHover: '--color-surface-hover',
  text: '--color-text',
  textBright: '--color-text-bright',
  textDim: '--color-text-dim',
  accentText: '--color-accent-text',
  gold: '--color-gold',
  primaryLight: '--color-primary-light',
} as const;

const DARK_TOKENS: WebBackgroundTokens = {
  surface: 'oklch(0.22 0.015 65)',
  surfaceAlt: 'oklch(0.19 0.015 65)',
  surfaceHover: 'oklch(0.26 0.015 65)',
  text: 'oklch(0.76 0.015 65)',
  textBright: 'oklch(0.90 0.01 65)',
  textDim: 'oklch(0.68 0.015 65)',
  accentText: 'oklch(0.78 0.13 75)',
  gold: 'oklch(0.74 0.09 85)',
  primaryLight: 'oklch(0.66 0.18 135)',
  noiseOpacity: 0.2,
  colorScheme: 'dark',
  isLight: false,
};

const LIGHT_TOKENS: WebBackgroundTokens = {
  surface: 'oklch(0.962 0.008 85)',
  surfaceAlt: 'oklch(0.925 0.01 85)',
  surfaceHover: 'oklch(0.885 0.012 85)',
  text: 'oklch(0.34 0.014 65)',
  textBright: 'oklch(0.21 0.014 65)',
  textDim: 'oklch(0.45 0.014 65)',
  accentText: 'oklch(0.48 0.14 65)',
  gold: 'oklch(0.50 0.10 85)',
  primaryLight: 'oklch(0.40 0.15 140)',
  noiseOpacity: 0.06,
  colorScheme: 'light',
  isLight: true,
};

const PASTEL_TOKENS: WebBackgroundTokens = {
  surface: 'oklch(0.945 0.032 160)',
  surfaceAlt: 'oklch(0.905 0.04 160)',
  surfaceHover: 'oklch(0.86 0.048 160)',
  text: 'oklch(0.32 0.028 160)',
  textBright: 'oklch(0.21 0.024 160)',
  textDim: 'oklch(0.44 0.024 160)',
  accentText: 'oklch(0.46 0.13 65)',
  gold: 'oklch(0.50 0.10 85)',
  primaryLight: 'oklch(0.40 0.14 145)',
  noiseOpacity: 0.08,
  colorScheme: 'light',
  isLight: true,
};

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

function hexToRgb(hex: string) {
  const value = normalizeHexColor(hex) ?? DEFAULT_CUSTOM_BACKGROUND_COLOR;
  return {
    r: parseInt(value.slice(1, 3), 16),
    g: parseInt(value.slice(3, 5), 16),
    b: parseInt(value.slice(5, 7), 16),
  };
}

function rgbToHex({ r, g, b }: { r: number; g: number; b: number }) {
  const channel = (value: number) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function mixHex(from: string, to: string, amount: number) {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  return rgbToHex({
    r: a.r + (b.r - a.r) * amount,
    g: a.g + (b.g - a.g) * amount,
    b: a.b + (b.b - a.b) * amount,
  });
}

function relativeLuminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const linear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function customTokens(color: string): WebBackgroundTokens {
  if (relativeLuminance(color) >= 0.18) {
    return {
      surface: color,
      surfaceAlt: mixHex(color, '#000000', 0.06),
      surfaceHover: mixHex(color, '#000000', 0.12),
      text: mixHex(color, '#000000', 0.78),
      textBright: mixHex(color, '#000000', 0.88),
      textDim: mixHex(color, '#000000', 0.6),
      accentText: 'oklch(0.48 0.14 65)',
      gold: 'oklch(0.50 0.10 85)',
      primaryLight: 'oklch(0.40 0.15 140)',
      noiseOpacity: 0.06,
      colorScheme: 'light',
      isLight: true,
    };
  }

  return {
    surface: color,
    surfaceAlt: mixHex(color, '#000000', 0.14),
    surfaceHover: mixHex(color, '#ffffff', 0.12),
    text: mixHex(color, '#ffffff', 0.78),
    textBright: mixHex(color, '#ffffff', 0.92),
    textDim: mixHex(color, '#ffffff', 0.62),
    accentText: 'oklch(0.78 0.13 75)',
    gold: 'oklch(0.74 0.09 85)',
    primaryLight: 'oklch(0.66 0.18 135)',
    noiseOpacity: 0.2,
    colorScheme: 'dark',
    isLight: false,
  };
}

export function resolveWebBackgroundTokens(selection: WebBackgroundSelection): WebBackgroundTokens {
  switch (selection.id) {
    case 'light':
      return LIGHT_TOKENS;
    case 'pastel':
      return PASTEL_TOKENS;
    case 'custom':
      return customTokens(normalizeHexColor(selection.customColor) ?? DEFAULT_CUSTOM_BACKGROUND_COLOR);
    default:
      return DARK_TOKENS;
  }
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
  const tokens = resolveWebBackgroundTokens(selection);

  if (selection.id === 'dark') {
    root.style.removeProperty('color-scheme');
    root.style.removeProperty('--surface-noise-opacity');
    for (const property of Object.values(TOKEN_PROPERTIES)) {
      root.style.removeProperty(property);
    }
    root.style.removeProperty('--color-gold-soft');
    root.style.removeProperty('--accent-gold');
    root.style.removeProperty('--accent-gold-soft');
    return;
  }

  root.style.colorScheme = tokens.colorScheme;
  root.style.setProperty('--surface-noise-opacity', String(tokens.noiseOpacity));
  for (const [token, property] of Object.entries(TOKEN_PROPERTIES)) {
    root.style.setProperty(property, tokens[token as keyof typeof TOKEN_PROPERTIES]);
  }
  const goldSoft = `color-mix(in oklab, ${tokens.gold} 55%, transparent)`;
  root.style.setProperty('--color-gold-soft', goldSoft);
  root.style.setProperty('--accent-gold', tokens.gold);
  root.style.setProperty('--accent-gold-soft', goldSoft);
}
