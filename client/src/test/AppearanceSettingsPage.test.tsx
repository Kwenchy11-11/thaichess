import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import AppearanceSettingsPage from '../components/AppearanceSettingsPage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { PieceStyleProvider } from '../lib/pieceStyle';

vi.mock('../components/Header', () => ({
  default: ({ subtitle }: { subtitle?: string }) => <div data-testid="header">{subtitle}</div>,
}));

vi.mock('../components/PieceSVG', () => ({
  default: ({ pieceThemeId, type, color }: { pieceThemeId?: string; type: string; color: string }) => (
    <div data-testid={`piece-svg-${pieceThemeId ?? 'context'}-${type}-${color}`} />
  ),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <PieceStyleProvider>
          <AppearanceSettingsPage />
        </PieceStyleProvider>
      </I18nProvider>
    </MemoryRouter>
  );
}

describe('AppearanceSettingsPage', () => {
  beforeEach(async () => {
    localStorage.clear();
    await preloadDetectedTranslations();
  });

  it('groups board themes into Makruk-friendly categories with real piece previews', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Classic' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Soft' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dark Mode' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Elegant' })).toBeInTheDocument();
    expect(screen.getAllByTestId(/piece-svg-/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/contrast checked/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/old vs makruk/i)).toBeInTheDocument();
    expect(screen.getAllByText(/single-surface makruk/i).length).toBeGreaterThan(0);
  });

  it('persists board and piece color theme selections immediately', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /dark wood/i }));
    fireEvent.click(screen.getByRole('button', { name: /pieces/i }));
    fireEvent.click(screen.getByRole('button', { name: /papercut storybook/i }));

    await waitFor(() => {
      expect(localStorage.getItem('thaichess-board-theme')).toBe('dark-wood');
      expect(localStorage.getItem('thaichess-piece-theme')).toBe('jade-bone');
    }, { timeout: 10000 });

    expect(screen.getAllByText('Dark Wood').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Papercut Storybook').length).toBeGreaterThan(0);
  }, 10000);

  it('lets the player pick a web background theme and saves it for this device', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Web background' }));

    await waitFor(() => {
      expect(localStorage.getItem('thaichess-web-background')).toContain('"id":"dark"');
    });
    expect(document.documentElement.dataset.webBackground).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: /light paper/i }));

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('thaichess-web-background') ?? '{}').id).toBe('light');
    });
    expect(document.documentElement.dataset.webBackground).toBe('light');

    fireEvent.change(screen.getByLabelText('Color'), { target: { value: '#f2e7d5' } });

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('thaichess-web-background') ?? '{}')).toMatchObject({
        id: 'custom',
        customColor: '#f2e7d5',
      });
    });
    expect(document.documentElement.dataset.webBackground).toBe('custom');

    fireEvent.click(screen.getByRole('button', { name: /reset to default/i }));

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('thaichess-web-background') ?? '{}').id).toBe('dark');
    });
    expect(document.documentElement.dataset.webBackground).toBe('dark');
  });
});
