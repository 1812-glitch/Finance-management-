import React, { useCallback } from 'react';
import { AppShell } from '../components/AppShell';
import { DonutChart, PageHeader, SectionHeader, StateMessage } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { api, useCachedQuery } from '../services/api';
import { buildDonutSegments, fmtCurrency, formatPeriodLabel } from '../utils/finance';

export default function Overview() {
  const { period } = useAuth();
  const fetchOverview = useCallback(() => api.overview(period), [period]);
  const { data, loading, error, reload } = useCachedQuery(`overview:${period}`, fetchOverview);

  const balances = data
    ? [
        { label: 'Current balance', value: fmtCurrency(data.balances.current), featured: true },
        { label: 'Monthly income', value: fmtCurrency(data.balances.monthlyIncome) },
        { label: 'Monthly expenses', value: fmtCurrency(data.balances.monthlyExpenses) },
      ]
    : [];

  const totalSpent = data?.budgets.reduce((sum, b) => sum + b.spent, 0) || 0;
  const totalMax = data?.budgets.reduce((sum, b) => sum + b.max, 0) || 0;
  const donutSegments = data ? buildDonutSegments(data.budgets, totalMax) : [];

  const billRows = data
    ? [
        { label: 'Paid bills', value: data.billsSummary.paidTotal, border: 'border-secondary', valueClass: 'text-on-surface' },
        { label: 'Total upcoming', value: data.billsSummary.upcomingTotal, border: 'border-warning', valueClass: 'text-on-surface' },
        { label: 'Due soon', value: data.billsSummary.dueSoonTotal, border: 'border-error', valueClass: 'text-error' },
      ]
    : [];

  return (
    <AppShell error={error} onRetry={reload}>
      <PageHeader
        title="Overview"
        subtitle={`Your balances, savings pots, budgets, and upcoming bills for ${formatPeriodLabel(period)}.`}
      />

      {loading && !data ? (
        <StateMessage message="Loading your financial overview..." />
      ) : data ? (
        <>
          <section aria-label="Account balances" className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
            {balances.map(({ label, value, featured }) => (
              <article
                key={label}
                className={`rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full ${
                  featured ? 'bg-primary text-on-primary' : 'bg-surface-container-lowest border border-outline-variant'
                }`}
              >
                <span className={`font-body text-body-md ${featured ? 'text-on-primary-container' : 'text-on-surface-variant'}`}>
                  {label}
                </span>
                <p
                  className={`font-headline text-display-lg-mobile md:text-display-lg tabular-nums ${
                    featured ? 'text-on-primary' : 'text-on-surface'
                  }`}
                >
                  {value}
                </p>
              </article>
            ))}
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
            <div className="xl:col-span-7 flex flex-col gap-gutter-lg">
              <section aria-labelledby="overview-pots-heading" className="card flex flex-col gap-gutter-md">
                <SectionHeader id="overview-pots-heading" title="Pots" linkLabel="See details" to="/pots" />
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-md items-center">
                  <div className="sm:col-span-5 bg-surface-container-low rounded-md p-gutter-md flex items-center gap-gutter-md">
                    <span className="material-symbols-outlined text-[28px] text-secondary" aria-hidden="true">
                      savings
                    </span>
                    <div>
                      <p className="font-body text-body-sm text-on-surface-variant">Total saved</p>
                      <p className="font-headline text-headline-lg-mobile text-on-surface tabular-nums">
                        {fmtCurrency(data.totalSaved)}
                      </p>
                    </div>
                  </div>
                  <div className="sm:col-span-7 grid grid-cols-2 gap-gutter-md">
                    {data.pots.slice(0, 4).map((pot) => (
                      <div key={pot.id} className={`pl-3 border-l-2 ${pot.border}`}>
                        <p className="font-body text-body-sm text-on-surface-variant">{pot.name}</p>
                        <p className="font-title text-title-md text-on-surface tabular-nums">
                          {fmtCurrency(pot.total)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section aria-labelledby="overview-tx-heading" className="card flex flex-col gap-gutter-md">
                <SectionHeader id="overview-tx-heading" title="Transactions" linkLabel="View all" to="/transactions" />
                {data.transactions.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-variant py-3">No transactions recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-outline-variant">
                    {data.transactions.map((tx) => (
                      <li key={tx.id} className="py-3 flex items-center justify-between gap-gutter-md">
                        <div className="flex items-center gap-gutter-md">
                          <span
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-label text-label-md ${
                              tx.amount >= 0 ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container text-on-surface'
                            }`}
                            aria-hidden="true"
                          >
                            {tx.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <p className="font-label text-label-lg text-on-surface">{tx.name}</p>
                            <p className="font-body text-body-sm text-on-surface-variant">{tx.category}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p
                            className={`font-label text-label-lg tabular-nums ${
                              tx.amount >= 0 ? 'text-secondary' : 'text-on-surface'
                            }`}
                          >
                            {fmtCurrency(tx.amount, true)}
                          </p>
                          <p className="font-body text-body-sm text-on-surface-variant">{tx.label}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <div className="xl:col-span-5 flex flex-col gap-gutter-lg">
              <section aria-labelledby="overview-budgets-heading" className="card flex flex-col gap-gutter-md">
                <SectionHeader id="overview-budgets-heading" title="Budgets" linkLabel="See details" to="/budgets" />
                <div className="flex flex-col sm:flex-row items-center gap-gutter-lg">
                  <DonutChart
                    segments={donutSegments}
                    headline={`$${Math.round(totalSpent).toLocaleString('en-US')}`}
                    subtext={`of $${Math.round(totalMax).toLocaleString('en-US')} limit`}
                    sizeClass="w-44 h-44"
                    headlineClass="text-headline-md"
                  />
                  <div className="flex-1 w-full flex flex-col gap-gutter-sm">
                    {data.budgets.map((item) => (
                      <div key={item.id} className={`flex items-center justify-between pl-3 border-l-2 ${item.border}`}>
                        <span className="font-body text-body-sm text-on-surface-variant">{item.category}</span>
                        <span className="font-label text-label-md text-on-surface tabular-nums">
                          {fmtCurrency(item.spent)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section aria-labelledby="overview-bills-heading" className="card flex flex-col gap-gutter-md">
                <SectionHeader
                  id="overview-bills-heading"
                  title="Recurring bills"
                  linkLabel="See details"
                  to="/recurring-bills"
                />
                <div className="flex flex-col gap-gutter-sm">
                  {billRows.map((row) => (
                    <div
                      key={row.label}
                      className={`bg-surface-container-low rounded px-4 py-3 flex items-center justify-between border-l-4 ${row.border}`}
                    >
                      <span className="font-body text-body-md text-on-surface-variant">{row.label}</span>
                      <span className={`font-label text-label-lg tabular-nums ${row.valueClass}`}>
                        {fmtCurrency(row.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </>
      ) : null}
    </AppShell>
  );
}
