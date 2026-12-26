import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from '../lib/i18n';
import { useBoardAppearance } from '../lib/pieceStyle';
import {
  DEFAULT_WEB_BACKGROUND,
  customBackgroundTone,
  normalizeHexColor,
  WEB_BACKGROUND_PRESET_IDS,
  type WebBackgroundSelection,
} from '../themes/backgrounds';

export function BackgroundPreview({
  selection,
  className = '',
}: {
  selection: WebBackgroundSelection;
  className?: string;
}) {
  const customColor = normalizeHexColor(selection.customColor) ?? DEFAULT_WEB_BACKGROUND.customColor;
  const isCustom = selection.id === 'custom';
  const previewStyle = {
    background: 'var(--color-surface)',
    borderColor: 'var(--color-surface-hover)',
    ...(isCustom ? { '--web-bg-custom': customColor } : {}),
  } as CSSProperties;

  return (
    <div
      aria-hidden
      data-web-background={selection.id}
      data-web-bg-tone={isCustom ? customBackgroundTone(customColor) : undefined}
      style={previewStyle}
      className={`flex h-24 w-full flex-col justify-between rounded-xl border p-2.5 ${className}`.trim()}
    >
      <div className="flex items-center justify-between">
        <span className="h-2 w-10 rounded-full" style={{ background: 'var(--color-text-bright)' }} />
        <span className="h-3 w-3 rounded-full" style={{ background: 'var(--color-accent-text)' }} />
      </div>
      <div className="rounded-lg p-2" style={{ background: 'var(--color-surface-alt)' }}>
        <span className="block h-1.5 w-3/4 rounded-full" style={{ background: 'var(--color-text)' }} />
        <span className="mt-1.5 block h-1.5 w-1/2 rounded-full" style={{ background: 'var(--color-text-dim)' }} />
      </div>
    </div>
  );
}

export default function WebBackgroundSettings() {
  const { t } = useTranslation();
  const {
    webBackgroundId,
    webBackgroundCustomColor,
    setWebBackgroundId,
    setWebBackgroundCustomColor,
  } = useBoardAppearance();
  const [hexDraft, setHexDraft] = useState(webBackgroundCustomColor);

  useEffect(() => {
    setHexDraft(webBackgroundCustomColor);
  }, [webBackgroundCustomColor]);

  const applyCustomColor = (value: string) => {
    const normalized = normalizeHexColor(value);
    if (!normalized) return;
    setWebBackgroundCustomColor(normalized);
    setWebBackgroundId('custom');
  };

  const isCustomActive = webBackgroundId === 'custom';
  const isDefaultActive = webBackgroundId === DEFAULT_WEB_BACKGROUND.id;
  const isHexValid = normalizeHexColor(hexDraft) !== null;
  const previewCustomColor = normalizeHexColor(hexDraft) ?? webBackgroundCustomColor;

  return (
    <div className="mt-5 space-y-5">
      <p className="max-w-2xl text-sm text-text-dim">{t('appearance.background_desc')}</p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {WEB_BACKGROUND_PRESET_IDS.map((preset) => {
          const isActive = webBackgroundId === preset;

          return (
            <button
              type="button"
              key={preset}
              onClick={() => setWebBackgroundId(preset)}
              aria-pressed={isActive}
              className={`rounded-2xl border p-3 text-left transition-[border-color,box-shadow,background-color] duration-200 ${
                isActive
                  ? 'border-primary/45 bg-primary/10 shadow-[0_14px_28px_rgba(85,148,63,0.18)]'
                  : 'border-surface-hover bg-surface hover:border-primary/30 hover:bg-surface-hover'
              }`}
            >
              <BackgroundPreview selection={{ id: preset, customColor: webBackgroundCustomColor }} />
              <div className="mt-3 flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-text-bright">
                    {t(`appearance.background_${preset}_label`)}
                  </div>
                  <div className="mt-1 text-xs text-text-dim">
                    {t(`appearance.background_${preset}_desc`)}
                  </div>
                </div>
                <span
                  className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                    isActive
                      ? 'border-primary bg-primary text-white'
                      : 'border-surface-hover bg-surface text-text-dim'
                  }`}
                >
                  {isActive ? '✓' : ''}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <section
        aria-label={t('appearance.background_custom_title')}
        className={`grid gap-4 rounded-2xl border p-4 sm:grid-cols-[minmax(0,1fr)_11rem] ${
          isCustomActive ? 'border-primary/45 bg-primary/10' : 'border-surface-hover bg-surface'
        }`}
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-text-bright">{t('appearance.background_custom_title')}</h3>
            {isCustomActive ? (
              <span className="rounded-full border border-primary/40 bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary-light">
                {t('appearance.background_active_badge')}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-text-dim">{t('appearance.background_custom_desc')}</p>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label
              htmlFor="web-background-color"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-text-dim"
            >
              {t('appearance.background_picker_label')}
            </label>
            <input
              id="web-background-color"
              type="color"
              value={normalizeHexColor(hexDraft) ?? webBackgroundCustomColor}
              onChange={(event) => applyCustomColor(event.target.value)}
              className="h-9 w-12 cursor-pointer rounded-lg border border-surface-hover bg-surface p-1"
            />
            <input
              type="text"
              aria-label={t('appearance.background_hex_label')}
              value={hexDraft}
              spellCheck={false}
              onChange={(event) => {
                const value = event.target.value;
                setHexDraft(value);
                if (normalizeHexColor(value)) applyCustomColor(value);
              }}
              className="h-9 w-28 rounded-lg border border-surface-hover bg-surface px-2 text-sm text-text-bright"
            />
            <button
              type="button"
              onClick={() => setWebBackgroundId('custom')}
              className="h-9 rounded-lg border border-primary/40 bg-primary/15 px-3 text-xs font-semibold text-primary-light transition-colors hover:bg-primary/25"
            >
              {t('appearance.background_apply_custom')}
            </button>
            {!isDefaultActive ? (
              <button
                type="button"
                onClick={() => setWebBackgroundId(DEFAULT_WEB_BACKGROUND.id)}
                className="h-9 rounded-lg border border-surface-hover bg-surface-alt/80 px-3 text-xs font-semibold text-text-dim transition-colors hover:text-text-bright"
              >
                {t('appearance.background_reset')}
              </button>
            ) : null}
          </div>
          {!isHexValid ? (
            <p className="mt-2 text-xs text-danger">{t('appearance.background_hex_invalid')}</p>
          ) : null}
        </div>

        <BackgroundPreview selection={{ id: 'custom', customColor: previewCustomColor }} />
      </section>
    </div>
  );
}
