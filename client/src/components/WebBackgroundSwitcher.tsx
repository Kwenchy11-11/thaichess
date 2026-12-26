import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../lib/i18n';
import { useBoardAppearance } from '../lib/pieceStyle';
import { routes } from '../lib/routes';
import {
  customBackgroundTone,
  DEFAULT_WEB_BACKGROUND,
  normalizeHexColor,
  WEB_BACKGROUND_PRESET_IDS,
} from '../themes/backgrounds';

interface WebBackgroundSwitcherProps {
  compact?: boolean;
  className?: string;
}

const triggerClass = (compact: boolean, className: string) =>
  `ui-btn-secondary inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-text-dim transition-colors hover:text-text-bright ${compact ? 'h-7' : 'h-9'} ${className}`.trim();

const optionClass = (active: boolean) =>
  `flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
    active
      ? 'border-primary/45 bg-primary/10 text-text-bright'
      : 'border-transparent text-text-dim hover:border-surface-hover hover:bg-surface hover:text-text-bright'
  }`;

export default function WebBackgroundSwitcher({ compact = false, className = '' }: WebBackgroundSwitcherProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const {
    webBackgroundId,
    webBackgroundCustomColor,
    setWebBackgroundId,
    setWebBackgroundCustomColor,
  } = useBoardAppearance();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);
  const panelId = useId();
  const customColor = normalizeHexColor(webBackgroundCustomColor) ?? DEFAULT_WEB_BACKGROUND.customColor;
  const swatchStyle = {
    '--web-bg-custom': customColor,
  } as CSSProperties;

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        aria-label={t('appearance.background_switcher_open')}
        title={t('appearance.background_switcher_open')}
        onClick={() => setOpen((value) => !value)}
        className={triggerClass(compact, className.includes('w-full') ? 'w-full' : '')}
      >
        <span className="text-sm leading-none" aria-hidden>◐</span>
        {t('appearance.background_switcher_short')}
      </button>

      {open ? (
        <dialog
          id={panelId}
          open
          aria-label={t('appearance.background_tab')}
          data-testid="web-background-switcher"
          className="absolute right-0 top-full z-50 m-0 mt-1 w-[min(17.5rem,calc(100vw-1.5rem))] max-w-none max-h-none rounded-xl border border-surface-hover/80 bg-surface-alt p-2 shadow-[0_16px_40px_rgba(0,0,0,0.35)]"
        >
          <p className="px-2 pb-1.5 pt-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-text-dim">
            {t('appearance.background_tab')}
          </p>
          <div
            role="radiogroup"
            aria-label={t('appearance.background_tab')}
            className="max-h-72 space-y-1 overflow-y-auto"
          >
            {WEB_BACKGROUND_PRESET_IDS.map((preset) => {
              const active = webBackgroundId === preset;

              return (
                <button
                  type="button"
                  key={preset}
                  role="radio"
                  aria-checked={active}
                  onClick={() => setWebBackgroundId(preset)}
                  className={optionClass(active)}
                >
                  <span
                    data-web-background={preset}
                    className="inline-flex h-6 w-8 shrink-0 overflow-hidden rounded border border-surface-hover/80"
                    aria-hidden
                  >
                    <span className="h-full w-1/2" style={{ background: 'var(--color-surface)' }} />
                    <span className="h-full w-1/2" style={{ background: 'var(--color-surface-alt)' }} />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {t(`appearance.background_${preset}_label`)}
                  </span>
                  {active ? (
                    <span className="text-[0.7rem] font-bold text-primary-light" aria-hidden>✓</span>
                  ) : null}
                </button>
              );
            })}

            <div
              data-web-background="custom"
              data-web-bg-tone={customBackgroundTone(customColor)}
              style={swatchStyle}
              className={optionClass(webBackgroundId === 'custom')}
            >
              <input
                type="color"
                aria-label={t('appearance.background_picker_label')}
                value={customColor}
                onChange={(event) => {
                  const normalized = normalizeHexColor(event.target.value);
                  if (!normalized) return;
                  setWebBackgroundCustomColor(normalized);
                  setWebBackgroundId('custom');
                }}
                className="h-6 w-8 shrink-0 cursor-pointer rounded border border-surface-hover/80 bg-surface p-0.5"
              />
              <span className="min-w-0 flex-1 truncate font-semibold">
                {t('appearance.background_custom_title')}
              </span>
              {webBackgroundId === 'custom' ? (
                <span className="text-[0.7rem] font-bold text-primary-light" aria-hidden>✓</span>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate(routes.appearanceSettings);
            }}
            className="mt-1.5 w-full rounded-lg border border-surface-hover/70 px-2.5 py-2 text-left text-xs font-semibold text-text-dim transition-colors hover:bg-surface hover:text-text-bright"
          >
            {t('appearance.background_switcher_settings')}
          </button>
        </dialog>
      ) : null}
    </div>
  );
}
