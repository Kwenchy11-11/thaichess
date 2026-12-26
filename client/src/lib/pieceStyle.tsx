import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  applyWebBackgroundTheme,
  DEFAULT_WEB_BACKGROUND,
  getInitialWebBackgroundSelection,
  normalizeHexColor,
  WEB_BACKGROUND_STORAGE_KEY,
  type WebBackgroundSelection,
  type WebBackgroundThemeId,
} from '../themes/backgrounds';
import {
  BOARD_THEMES,
  DEFAULT_BOARD_THEME_ID,
  getBoardThemeById,
  type BoardThemeConfig,
  type BoardThemeId,
} from '../themes/boards';
import {
  CORE_PIECE_SHAPE_LABEL,
  DEFAULT_PIECE_THEME_ID,
  PIECE_THEMES,
  getPieceThemeById,
  type PieceThemeConfig,
  type PieceThemeId,
} from '../themes/pieces';

type BoardAppearanceContextValue = {
  boardThemeId: BoardThemeId;
  setBoardThemeId: (themeId: BoardThemeId) => void;
  boardTheme: BoardThemeConfig;
  boardThemes: readonly BoardThemeConfig[];
  pieceThemeId: PieceThemeId;
  setPieceThemeId: (themeId: PieceThemeId) => void;
  pieceTheme: PieceThemeConfig;
  pieceThemes: readonly PieceThemeConfig[];
  corePieceShapeLabel: string;
  webBackgroundId: WebBackgroundThemeId;
  webBackgroundCustomColor: string;
  setWebBackgroundId: (themeId: WebBackgroundThemeId) => void;
  setWebBackgroundCustomColor: (color: string) => void;
};

const PIECE_STORAGE_KEY = 'thaichess-piece-theme';
const LEGACY_PIECE_STORAGE_KEY = 'thaichess-piece-style';
const BOARD_STORAGE_KEY = 'thaichess-board-theme';

const BoardAppearanceContext = createContext<BoardAppearanceContextValue | null>(null);
const FALLBACK_APPEARANCE: BoardAppearanceContextValue = {
  boardThemeId: DEFAULT_BOARD_THEME_ID,
  setBoardThemeId: () => {},
  boardTheme: getBoardThemeById(DEFAULT_BOARD_THEME_ID),
  boardThemes: BOARD_THEMES,
  pieceThemeId: DEFAULT_PIECE_THEME_ID,
  setPieceThemeId: () => {},
  pieceTheme: getPieceThemeById(DEFAULT_PIECE_THEME_ID),
  pieceThemes: PIECE_THEMES,
  corePieceShapeLabel: CORE_PIECE_SHAPE_LABEL,
  webBackgroundId: DEFAULT_WEB_BACKGROUND.id,
  webBackgroundCustomColor: DEFAULT_WEB_BACKGROUND.customColor,
  setWebBackgroundId: () => {},
  setWebBackgroundCustomColor: () => {},
};

function normalizeLegacyPieceTheme(saved: string | null): PieceThemeId {
  switch (saved) {
    case 'classic':
    case 'traditional':
    case 'classic-ivory-ink':
      return 'classic-ivory-ink';
    case 'obsidian':
    case 'obsidian-pearl':
      return 'obsidian-pearl';
    case 'western':
    case 'ivory':
    case 'gold-ebony':
      return 'gold-ebony';
    case 'glyph':
    case 'jade-bone':
      return 'jade-bone';
    case 'crimson-sand':
      return 'crimson-sand';
    default:
      return DEFAULT_PIECE_THEME_ID;
  }
}

function getInitialPieceTheme(): PieceThemeId {
  if (typeof window === 'undefined') return DEFAULT_PIECE_THEME_ID;

  const saved = window.localStorage.getItem(PIECE_STORAGE_KEY);
  if (saved) return getPieceThemeById(saved).id;

  return normalizeLegacyPieceTheme(window.localStorage.getItem(LEGACY_PIECE_STORAGE_KEY));
}

function normalizeLegacyBoardTheme(saved: string | null): BoardThemeId {
  switch (saved) {
    case 'classic-wood':
      return 'classic-wood';
    case 'rosewood':
      return 'dark-wood';
    case 'jade-grove':
      return 'jade';
    case 'riverstone':
    case 'midnight-blue':
    case 'monsoon':
      return 'slate';
    case 'silk-orchid':
      return 'ivory';
    case 'sandstone':
      return 'classic-wood';
    case 'dark-wood':
    case 'jade':
    case 'ivory':
    case 'slate':
      return saved;
    default:
      return DEFAULT_BOARD_THEME_ID;
  }
}

function getInitialBoardTheme(): BoardThemeId {
  if (typeof window === 'undefined') return DEFAULT_BOARD_THEME_ID;
  return getBoardThemeById(normalizeLegacyBoardTheme(window.localStorage.getItem(BOARD_STORAGE_KEY))).id;
}

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [pieceThemeId, setPieceThemeId] = useState<PieceThemeId>(getInitialPieceTheme);
  const [boardThemeId, setBoardThemeId] = useState<BoardThemeId>(getInitialBoardTheme);
  const [webBackground, setWebBackground] = useState<WebBackgroundSelection>(getInitialWebBackgroundSelection);

  const setWebBackgroundId = useCallback((themeId: WebBackgroundThemeId) => {
    setWebBackground((previous) => ({ ...previous, id: themeId }));
  }, []);

  const setWebBackgroundCustomColor = useCallback((color: string) => {
    const normalized = normalizeHexColor(color);
    if (!normalized) return;
    setWebBackground((previous) => ({ ...previous, customColor: normalized }));
  }, []);

  useEffect(() => {
    window.localStorage.setItem(WEB_BACKGROUND_STORAGE_KEY, JSON.stringify(webBackground));
    applyWebBackgroundTheme(webBackground);
  }, [webBackground]);

  useEffect(() => {
    window.localStorage.setItem(PIECE_STORAGE_KEY, pieceThemeId);
    window.localStorage.removeItem(LEGACY_PIECE_STORAGE_KEY);
  }, [pieceThemeId]);

  useEffect(() => {
    window.localStorage.setItem(BOARD_STORAGE_KEY, boardThemeId);
  }, [boardThemeId]);

  const value = useMemo<BoardAppearanceContextValue>(() => {
    const boardTheme = getBoardThemeById(boardThemeId);
    const pieceTheme = getPieceThemeById(pieceThemeId);

    return {
      boardThemeId,
      setBoardThemeId,
      boardTheme,
      boardThemes: BOARD_THEMES,
      pieceThemeId,
      setPieceThemeId,
      pieceTheme,
      pieceThemes: PIECE_THEMES,
      corePieceShapeLabel: CORE_PIECE_SHAPE_LABEL,
      webBackgroundId: webBackground.id,
      webBackgroundCustomColor: webBackground.customColor,
      setWebBackgroundId,
      setWebBackgroundCustomColor,
    };
  }, [boardThemeId, pieceThemeId, webBackground, setWebBackgroundId, setWebBackgroundCustomColor]);

  return (
    <BoardAppearanceContext.Provider value={value}>
      {children}
    </BoardAppearanceContext.Provider>
  );
}

export const PieceStyleProvider = AppearanceProvider;

export function useBoardAppearance() {
  const context = useContext(BoardAppearanceContext);
  if (!context) {
    return FALLBACK_APPEARANCE;
  }
  return context;
}

// Backward-compatible alias for older imports and test mocks.
export const usePieceStyle = useBoardAppearance;
