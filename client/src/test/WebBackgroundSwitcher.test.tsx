import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import WebBackgroundSwitcher from '../components/WebBackgroundSwitcher';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { PieceStyleProvider } from '../lib/pieceStyle';

function renderSwitcher() {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <PieceStyleProvider>
          <WebBackgroundSwitcher compact />
        </PieceStyleProvider>
      </I18nProvider>
    </MemoryRouter>,
  );
}

describe('WebBackgroundSwitcher', () => {
  beforeEach(async () => {
    localStorage.clear();
    await preloadDetectedTranslations();
  });

  it('opens from the header trigger, switches presets and closes with Escape', async () => {
    renderSwitcher();

    const trigger = screen.getByRole('button', { name: /change web background theme/i });
    fireEvent.click(trigger);

    expect(screen.getByTestId('web-background-switcher')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /pastel sky/i }));

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('thaichess-web-background') ?? '{}').id).toBe('sky');
    });
    expect(document.documentElement.dataset.webBackground).toBe('sky');
    expect(screen.getByRole('radio', { name: /pastel sky/i })).toHaveAttribute('aria-checked', 'true');

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByTestId('web-background-switcher')).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
  });

  it('applies a custom color picked from the header menu', async () => {
    renderSwitcher();

    fireEvent.click(screen.getByRole('button', { name: /change web background theme/i }));
    fireEvent.change(screen.getByLabelText('Color'), { target: { value: '#f2e7d5' } });

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('thaichess-web-background') ?? '{}')).toMatchObject({
        id: 'custom',
        customColor: '#f2e7d5',
      });
    });
    expect(document.documentElement.dataset.webBackground).toBe('custom');
    expect(document.documentElement.dataset.webBgTone).toBe('light');
  });
});
