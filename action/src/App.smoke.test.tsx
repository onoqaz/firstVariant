import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';
import { ProgressProvider } from './store/useProgressStore';

vi.mock('./features/car3d/CarScene3D', () => ({
  CarScene3D: () => <div data-testid="mock-car-scene-3d">3D Scene Mock</div>,
}));

const ROUTES = [
  '/course',
  '/course/01',
  '/quiz/01',
  '/simulators',
  '/tools',
  '/probe',
  '/garage-sim',
  '/scope',
  '/xray',
  '/mistakes',
  '/fuel-trims',
  '/hunt',
  '/workbench',
  '/car-3d',
];

describe('App routes smoke test', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ exists: false, state: null }),
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it.each(ROUTES)('renders route %s without crashing', async (route) => {
    const { container } = render(
      <ProgressProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </ProgressProvider>
    );

    await waitFor(() => {
      expect(container.textContent?.trim().length).toBeGreaterThan(0);
    });
  });
});
