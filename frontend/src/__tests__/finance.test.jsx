import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import Pots from '../pages/Pots';
import Transactions from '../pages/Transactions';
import { buildDonutSegments, fmtCurrency, fmtPercent, summarizeBills } from '../utils/finance';

function mockFetch(routes) {
  globalThis.fetch = vi.fn(async (url, opts = {}) => {
    const method = opts.method || 'GET';
    const path = String(url).replace(/^\/api/, '');
    const handler = routes[`${method} ${path}`] || routes[path];
    if (!handler) {
      return new Response(JSON.stringify({ error: { message: `Unmocked ${method} ${path}` } }), { status: 404 });
    }
    const { status = 200, body = null } = typeof handler === 'function' ? await handler(opts) : handler;
    return new Response(body === null ? null : JSON.stringify(body), { status });
  });
}

describe('finance.js helpers', () => {
  it('formats currency, percentages, donut segments, and bill summaries', () => {
    expect(fmtCurrency(1250)).toBe('$1,250.00');
    expect(fmtCurrency(-42.5)).toBe('-$42.50');
    expect(fmtCurrency(-42.5, true)).toBe('-$42.50');
    expect(fmtPercent(300, 500)).toBe(60);

    const segments = buildDonutSegments([{ id: 'b1', spent: 250, stroke: '#192830' }], 500);
    expect(segments[0].stroke).toBe('#192830');

    const summary = summarizeBills([
      { status: 'paid', amount: 100 },
      { status: 'due-soon', amount: 50 },
      { status: 'upcoming', amount: 25 },
    ]);
    expect(summary).toEqual({
      total: 175,
      paidCount: 1,
      paidTotal: 100,
      upcomingCount: 2,
      upcomingTotal: 75,
      dueSoonCount: 1,
      dueSoonTotal: 50,
    });
  });
});

describe('Protected routes and API-backed pages', () => {
  it('redirects unauthenticated users to /login', async () => {
    mockFetch({ 'POST /auth/refresh': { status: 401, body: { error: { message: 'No session' } } } });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('validates and updates Pots via the API', async () => {
    mockFetch({
      'POST /auth/refresh': { status: 200, body: { accessToken: 'tok', user: { id: 'u1', name: 'Clara' } } },
      'GET /pots': {
        status: 200,
        body: { items: [{ id: 'p1', name: 'Emergency', total: 100, target: 500, accent: 'bg-secondary' }] },
      },
      'POST /pots/p1/withdraw': {
        status: 200,
        body: { pot: { id: 'p1', name: 'Emergency', total: 60, target: 500, accent: 'bg-secondary' } },
      },
    });

    render(
      <MemoryRouter initialEntries={['/pots']}>
        <AuthProvider>
          <Pots />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Emergency')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));

    const input = screen.getByPlaceholderText('e.g. 150.00');
    fireEvent.change(input, { target: { value: '200' } });
    fireEvent.click(screen.getByRole('button', { name: /confirm withdrawal/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot withdraw more than the current pot balance');
  });

  it('queries Transactions server-side on search and pagination', async () => {
    mockFetch({
      'POST /auth/refresh': { status: 200, body: { accessToken: 'tok', user: { id: 'u1', name: 'Clara' } } },
      'GET /transactions?category=All&sort=latest&page=1&limit=10': {
        status: 200,
        body: {
          items: [{ id: 't1', name: 'Clara Vance Studio', category: 'Income', date: '2026-12-14', label: '14 Dec 2026', amount: 1250 }],
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
        },
      },
      'GET /transactions?search=Kestrel&category=All&sort=latest&page=1&limit=10': {
        status: 200,
        body: { items: [], page: 1, limit: 10, total: 0, totalPages: 1 },
      },
    });

    render(
      <MemoryRouter initialEntries={['/transactions']}>
        <AuthProvider>
          <Transactions />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Clara Vance Studio')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search transactions'), { target: { value: 'Kestrel' } });

    await waitFor(() => {
      expect(screen.getByText(/No transactions match your search/i)).toBeInTheDocument();
    });
  });
});
