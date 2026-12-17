import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PERIOD_OPTIONS } from '../utils/finance';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', mobileLabel: 'Overview', icon: 'home', end: true },
  { to: '/transactions', label: 'Transactions', mobileLabel: 'Ledger', icon: 'swap_vert' },
  { to: '/budgets', label: 'Budgets', mobileLabel: 'Budgets', icon: 'donut_small' },
  { to: '/pots', label: 'Pots', mobileLabel: 'Pots', icon: 'savings' },
  { to: '/recurring-bills', label: 'Recurring bills', mobileLabel: 'Bills', icon: 'receipt_long' },
];

export function AppShell({ error, onRetry, children }) {
  const { user, period, setPeriod, logout } = useAuth();

  function renderBrand(iconSize, extraClass = '') {
    return (
      <Link to="/" className={`flex items-center gap-gutter-sm ${extraClass}`}>
        <span className={`material-symbols-outlined ${iconSize} text-secondary-container`} aria-hidden="true">
          account_balance_wallet
        </span>
        <span className="font-headline text-headline-sm text-on-primary">Vespera</span>
      </Link>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface font-body">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded focus:bg-primary focus:text-on-primary"
      >
        Skip to main content
      </a>

      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-primary text-on-primary min-h-screen px-4 py-8 justify-between">
        <div className="flex flex-col gap-gutter-xl">
          {renderBrand('text-[24px]', 'px-3 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-primary')}
          <nav aria-label="Primary navigation" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-gutter-md px-3.5 py-2.5 rounded font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-primary ${
                    isActive
                      ? 'bg-primary-container text-on-primary'
                      : 'text-on-primary-container hover:bg-primary-container/60 hover:text-on-primary transition-colors duration-state-change'
                  }`
                }
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="px-3.5 pt-gutter-md border-t border-primary-container flex flex-col gap-2">
          <label className="flex flex-col gap-1">
            <span className="font-body text-body-sm text-on-primary-container">Period</span>
            <select
              aria-label="Billing period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rounded bg-primary-container text-on-primary px-2.5 py-1.5 font-body text-body-sm border border-primary-container focus:outline-none focus:ring-2 focus:ring-on-primary"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <p className="font-label text-label-md text-on-primary truncate mt-1">{user?.name || 'Account'}</p>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 text-left font-label text-label-sm text-on-primary-container hover:text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-primary rounded py-1"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              logout
            </span>
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <header className="lg:hidden bg-primary text-on-primary px-gutter-md py-3 flex items-center justify-between gap-2">
        {renderBrand('text-[22px]')}
        <div className="flex items-center gap-3">
          <select
            aria-label="Billing period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="rounded bg-primary-container text-on-primary px-2 py-1 font-body text-body-sm"
          >
            {PERIOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={logout}
            className="font-label text-label-sm text-on-primary-container hover:text-on-primary"
          >
            Sign out
          </button>
        </div>
      </header>

      <main id="main-content" className="flex-1 min-w-0 px-gutter-md py-gutter-lg md:px-gutter-xl md:py-gutter-xl pb-24 lg:pb-gutter-xl">
        <div className="max-w-6xl mx-auto flex flex-col gap-gutter-lg">
          {error && (
            <div role="alert" className="rounded-md bg-error-container text-on-error-container px-4 py-3 flex items-center justify-between gap-4">
              <span className="font-body text-body-md">{error}</span>
              {onRetry && (
                <button type="button" onClick={onRetry} className="font-label text-label-md underline shrink-0">
                  Retry
                </button>
              )}
            </div>
          )}
          {children}
        </div>
      </main>

      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-primary text-on-primary border-t border-primary-container grid grid-cols-5"
      >
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-2.5 gap-1 ${
                isActive ? 'bg-primary-container text-on-primary' : 'text-on-primary-container'
              }`
            }
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {item.icon}
            </span>
            <span className="font-label text-label-sm">{item.mobileLabel}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default AppShell;
