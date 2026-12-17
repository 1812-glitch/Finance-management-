import React, { useCallback, useRef, useState } from 'react';
import { AppShell } from '../components/AppShell';
import {
  EditDeleteButtons,
  FormField,
  FormModal,
  PageHeader,
  SearchInput,
  SelectField,
  StateMessage,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { api, invalidateQueries, useCachedQuery } from '../services/api';
import { fmtCurrency, formatPeriodLabel } from '../utils/finance';

const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest due date' },
  { value: 'oldest', label: 'Earliest due date' },
  { value: 'az', label: 'A to Z' },
  { value: 'za', label: 'Z to A' },
  { value: 'highest', label: 'Highest' },
  { value: 'lowest', label: 'Lowest' },
];

const STATUS_BADGE = {
  paid: { label: 'Paid', classes: 'bg-secondary-container text-on-secondary-container' },
  'due-soon': { label: 'Due soon', classes: 'bg-error-container text-on-error-container' },
  upcoming: { label: 'Upcoming', classes: 'bg-surface-container text-on-surface-variant' },
};

export default function RecurringBills() {
  const { period } = useAuth();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('latest');

  const [editingId, setEditingId] = useState(null);
  const [titleInput, setTitleInput] = useState('');
  const [dayInput, setDayInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const modalRef = useRef(null);

  const fetchBills = useCallback(
    () => api.bills.list({ month: period, search, sort }),
    [period, search, sort],
  );
  const { data, loading, error, reload } = useCachedQuery(
    `bills:${period}:${search}:${sort}`,
    fetchBills,
  );

  const summary = data?.summary || {
    total: 0,
    paidCount: 0,
    paidTotal: 0,
    upcomingCount: 0,
    upcomingTotal: 0,
    dueSoonCount: 0,
    dueSoonTotal: 0,
  };
  const visibleBills = data?.items || [];

  const summaryRows = [
    { label: 'Paid bills', count: summary.paidCount, total: summary.paidTotal, tone: 'text-on-surface-variant', valTone: 'text-on-surface' },
    { label: 'Total upcoming', count: summary.upcomingCount, total: summary.upcomingTotal, tone: 'text-on-surface-variant', valTone: 'text-on-surface' },
    { label: 'Due soon', count: summary.dueSoonCount, total: summary.dueSoonTotal, tone: 'text-error', valTone: 'text-error' },
  ];

  function openModal(bill = null) {
    setEditingId(bill ? bill.id : null);
    setTitleInput(bill ? bill.title : '');
    setDayInput(bill ? String(bill.day) : '');
    setAmountInput(bill ? String(bill.amount) : '');
    setErrors({});
    setFormError('');
    modalRef.current?.showModal();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const title = titleInput.trim();
    const day = parseInt(dayInput, 10);
    const amount = parseFloat(amountInput);
    const nextErrors = {};

    if (!title) nextErrors.title = 'Enter a bill title.';
    if (Number.isNaN(day) || day < 1 || day > 31) nextErrors.day = 'Day must be between 1 and 31.';
    if (Number.isNaN(amount) || amount <= 0) nextErrors.amount = 'Enter an amount greater than $0.00.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      if (editingId) {
        await api.bills.update(editingId, { title, day, amount });
      } else {
        await api.bills.create({ title, day, amount });
      }
      modalRef.current?.close();
      invalidateQueries(['bills', 'overview']);
    } catch (err) {
      setFormError(err.message);
      if (err.fields) setErrors(err.fields);
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePay(id) {
    setActionError('');
    try {
      await api.bills.pay(id, period);
      invalidateQueries(['bills', 'overview', 'transactions', 'budgets']);
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function handleDelete(id) {
    setActionError('');
    try {
      await api.bills.remove(id);
      invalidateQueries(['bills', 'overview']);
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <AppShell error={actionError || error} onRetry={reload}>
      <PageHeader
        title="Recurring bills"
        subtitle={`Monthly obligations and current payment status for ${formatPeriodLabel(period)}.`}
        actionLabel="Add new bill"
        onAction={() => openModal()}
      />

      {loading && !data ? (
        <StateMessage message="Loading recurring bills..." />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
          <div className="xl:col-span-4 flex flex-col gap-gutter-md">
            <article className="bg-primary text-on-primary rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
              <span className="material-symbols-outlined text-[28px] text-secondary-container" aria-hidden="true">
                receipt_long
              </span>
              <p className="font-body text-body-md text-on-primary-container mt-2">Total bills</p>
              <p className="font-headline text-display-lg-mobile text-on-primary tabular-nums">
                {fmtCurrency(summary.total)}
              </p>
            </article>

            <article className="card flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-on-surface">Summary</h2>
              <ul className="divide-y divide-outline-variant">
                {summaryRows.map((row) => (
                  <li key={row.label} className="py-2.5 flex items-center justify-between">
                    <span className={`font-body text-body-md ${row.tone}`}>{row.label}</span>
                    <span className={`font-label text-label-md tabular-nums ${row.valTone}`}>
                      {row.count} ({fmtCurrency(row.total)})
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <section aria-label="Recurring bills list" className="xl:col-span-8 card flex flex-col gap-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <SearchInput
                value={search}
                onChange={setSearch}
                label="Search recurring bills"
                placeholder="Search bills"
                widthClass="w-full sm:w-72"
              />
              <SelectField label="Sort by" value={sort} onChange={setSort} options={SORT_OPTIONS} />
            </div>

            {visibleBills.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant py-8 text-center">
                No recurring bills found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="border-b border-outline-variant">
                    <tr>
                      <th scope="col" className="py-3 pr-4 font-label text-label-md text-on-surface-variant">
                        Bill title
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-variant">
                        Due date
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-variant text-right">
                        Amount
                      </th>
                      <th scope="col" className="py-3 pl-4 font-label text-label-md text-on-surface-variant text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {visibleBills.map((bill) => {
                      const badge = STATUS_BADGE[bill.status];
                      return (
                        <tr key={bill.id} className="hover:bg-surface-container-low transition-colors duration-state-change">
                          <td className="py-3.5 pr-4 font-label text-label-lg text-on-surface">{bill.title}</td>
                          <td className="py-3.5 px-4 font-body text-body-md text-on-surface-variant">
                            <div className="flex flex-wrap items-center gap-2">
                              <span>{bill.due}</span>
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-sm ${badge.classes}`}>
                                {badge.label}
                              </span>
                            </div>
                          </td>
                          <td
                            className={`py-3.5 px-4 font-label text-label-lg text-right tabular-nums ${
                              bill.status === 'due-soon' ? 'text-error' : 'text-on-surface'
                            }`}
                          >
                            {fmtCurrency(bill.amount)}
                          </td>
                          <td className="py-3.5 pl-4 text-right">
                            <div className="inline-flex items-center justify-end gap-gutter-xs">
                              {bill.status !== 'paid' && (
                                <button
                                  type="button"
                                  onClick={() => handlePay(bill.id)}
                                  className="btn-sm-outline text-secondary"
                                >
                                  Mark paid
                                </button>
                              )}
                              <EditDeleteButtons
                                gapClass="gap-gutter-xs"
                                onEdit={() => openModal(bill)}
                                onDelete={() => handleDelete(bill.id)}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      <FormModal
        dialogRef={modalRef}
        titleId="bill-modal-title"
        title={editingId ? 'Edit recurring bill' : 'Add recurring bill'}
        subtitle="Track a monthly recurring expense."
        submitLabel="Save bill"
        submitting={submitting}
        formError={formError}
        onClose={() => modalRef.current?.close()}
        onSubmit={handleSubmit}
      >
        <FormField
          label="Bill title"
          type="text"
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
          placeholder="e.g. Northstar Fiber"
          error={errors.title}
        />
        <FormField
          label="Due day of month (1-31)"
          type="number"
          min="1"
          max="31"
          value={dayInput}
          onChange={(e) => setDayInput(e.target.value)}
          placeholder="e.g. 15"
          error={errors.day}
        />
        <FormField
          label="Amount ($)"
          type="number"
          step="0.01"
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          placeholder="e.g. 68.00"
          error={errors.amount}
        />
      </FormModal>
    </AppShell>
  );
}
