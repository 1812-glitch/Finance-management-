import React, { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import {
  DonutChart,
  EditDeleteButtons,
  FormField,
  FormModal,
  PageHeader,
  ProgressBar,
  StateMessage,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { api, invalidateQueries, useCachedQuery } from '../services/api';
import { buildDonutSegments, fmtCurrency, fmtPercent } from '../utils/finance';

export default function Budgets() {
  const { period } = useAuth();
  const fetchBudgets = useCallback(() => api.budgets.list(period), [period]);
  const { data, loading, error, reload } = useCachedQuery(`budgets:${period}`, fetchBudgets);

  const [editingId, setEditingId] = useState(null);
  const [categoryInput, setCategoryInput] = useState('');
  const [maxInput, setMaxInput] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const modalRef = useRef(null);

  const budgets = data?.items || [];
  const totalSpent = budgets.reduce((sum, item) => sum + item.spent, 0);
  const totalMax = budgets.reduce((sum, item) => sum + item.max, 0);
  const donutSegments = buildDonutSegments(budgets, totalMax);

  function openModal(budget = null) {
    setEditingId(budget ? budget.id : null);
    setCategoryInput(budget ? budget.category : '');
    setMaxInput(budget ? String(budget.max) : '');
    setErrors({});
    setFormError('');
    modalRef.current?.showModal();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const category = categoryInput.trim();
    const max = parseFloat(maxInput);
    const nextErrors = {};

    if (!category) nextErrors.category = 'Enter a budget category name.';
    if (Number.isNaN(max) || max <= 0) nextErrors.max = 'Enter a maximum spend greater than $0.00.';

    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      if (editingId) {
        await api.budgets.update(editingId, { category, max });
      } else {
        await api.budgets.create({ category, max });
      }
      modalRef.current?.close();
      invalidateQueries(['budgets', 'overview']);
    } catch (err) {
      setFormError(err.message);
      if (err.fields) setErrors(err.fields);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    setActionError('');
    try {
      await api.budgets.remove(id);
      invalidateQueries(['budgets', 'overview']);
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <AppShell error={actionError || error} onRetry={reload}>
      <PageHeader
        title="Budgets"
        subtitle="Track monthly category caps and inspect the three latest charges in each."
        actionLabel="Add new budget"
        onAction={() => openModal()}
      />

      {loading && !data ? (
        <StateMessage message="Loading budgets..." />
      ) : budgets.length === 0 ? (
        <StateMessage
          message="No budgets created yet. Set a monthly category cap to track spending."
          actionLabel="Add new budget"
          onAction={() => openModal()}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
          <section aria-labelledby="spending-summary-heading" className="xl:col-span-5 card flex flex-col gap-gutter-lg">
            <div className="flex flex-col items-center py-4">
              <DonutChart
                segments={donutSegments}
                headline={`$${Math.round(totalSpent).toLocaleString('en-US')}`}
                subtext={`of $${Math.round(totalMax).toLocaleString('en-US')} limit`}
              />
            </div>

            <div>
              <h2 id="spending-summary-heading" className="font-headline text-headline-sm text-on-surface mb-gutter-sm">
                Spending summary
              </h2>
              <ul className="divide-y divide-outline-variant">
                {budgets.map((budget) => (
                  <li key={budget.id} className="py-2.5 flex items-center justify-between">
                    <span className={`pl-3 border-l-2 ${budget.border} font-body text-body-md text-on-surface-variant`}>
                      {budget.category}
                    </span>
                    <span className="font-label text-label-md text-on-surface tabular-nums">
                      {fmtCurrency(budget.spent)}{' '}
                      <span className="text-on-surface-variant font-normal">of {fmtCurrency(budget.max)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section aria-label="Budget categories" className="xl:col-span-7 flex flex-col gap-gutter-md">
            {budgets.map((budget) => {
              const pct = fmtPercent(budget.spent, budget.max);
              const remaining = Math.max(0, budget.max - budget.spent);

              return (
                <article key={budget.id} className="card flex flex-col gap-gutter-md">
                  <header className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span className={`w-3 h-3 rounded-full ${budget.accent}`} aria-hidden="true" />
                      <h3 className="font-headline text-headline-sm text-on-surface">{budget.category}</h3>
                    </div>
                    <EditDeleteButtons onEdit={() => openModal(budget)} onDelete={() => handleDelete(budget.id)} />
                  </header>

                  <div className="flex flex-col gap-gutter-sm">
                    <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      Maximum of {fmtCurrency(budget.max)}
                    </p>
                    <ProgressBar pct={pct} accentClass={budget.accent} heightClass="h-3 p-0.5" />
                    <div className="grid grid-cols-2 gap-gutter-md pt-1">
                      <div className={`pl-3 border-l-2 ${budget.border}`}>
                        <p className="font-body text-body-sm text-on-surface-variant">Spent</p>
                        <p className="font-label text-label-lg text-on-surface tabular-nums">{fmtCurrency(budget.spent)}</p>
                      </div>
                      <div className="pl-3 border-l-2 border-outline-variant">
                        <p className="font-body text-body-sm text-on-surface-variant">Remaining</p>
                        <p className="font-label text-label-lg text-on-surface tabular-nums">{fmtCurrency(remaining)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between">
                      <h4 className="font-label text-label-md text-on-surface">Latest spending</h4>
                      <Link to="/transactions" className="font-label text-label-sm text-on-surface-variant hover:text-on-surface">
                        See all
                      </Link>
                    </div>
                    {budget.recent.length > 0 ? (
                      <ul className="divide-y divide-outline-variant">
                        {budget.recent.slice(0, 3).map((charge) => (
                          <li key={charge.id || `${charge.name}-${charge.date}`} className="py-2 flex items-center justify-between gap-gutter-sm">
                            <div>
                              <p className="font-label text-label-md text-on-surface">{charge.name}</p>
                              <p className="font-body text-body-sm text-on-surface-variant">{charge.date}</p>
                            </div>
                            <span className="font-label text-label-md text-on-surface tabular-nums">
                              {fmtCurrency(charge.amount, true)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="font-body text-body-sm text-on-surface-variant py-2">
                        No recent transactions recorded in this category.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      )}

      <FormModal
        dialogRef={modalRef}
        titleId="budget-modal-title"
        title={editingId ? 'Edit budget' : 'Add new budget'}
        subtitle="Set a monthly spending limit for a category."
        submitLabel="Save budget"
        submitting={submitting}
        formError={formError}
        onClose={() => modalRef.current?.close()}
        onSubmit={handleSubmit}
      >
        <FormField
          label="Budget category"
          type="text"
          value={categoryInput}
          onChange={(e) => setCategoryInput(e.target.value)}
          placeholder="e.g. Travel"
          error={errors.category}
        />
        <FormField
          label="Maximum spend ($)"
          type="number"
          step="0.01"
          value={maxInput}
          onChange={(e) => setMaxInput(e.target.value)}
          placeholder="e.g. 400.00"
          error={errors.max}
        />
      </FormModal>
    </AppShell>
  );
}
