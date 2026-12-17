import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from '../components/AppShell';
import {
  EditDeleteButtons,
  FormField,
  FormModal,
  PageHeader,
  SearchInput,
  SelectField,
  SelectFormField,
  StateMessage,
} from '../components/ui';
import { api, invalidateQueries, useCachedQuery } from '../services/api';
import { CATEGORIES, fmtCurrency } from '../utils/finance';

const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'az', label: 'A to Z' },
  { value: 'za', label: 'Z to A' },
  { value: 'highest', label: 'Highest' },
  { value: 'lowest', label: 'Lowest' },
];

const CATEGORY_OPTIONS = [
  { value: 'All', label: 'All transactions' },
  ...CATEGORIES.map((c) => ({ value: c, label: c })),
];

const PAGE_SIZE = 10;

export default function Transactions() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('latest');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState(null);
  const [nameInput, setNameInput] = useState('');
  const [catInput, setCatInput] = useState('Groceries');
  const [typeInput, setTypeInput] = useState('expense');
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const modalRef = useRef(null);

  const fetchList = useCallback(
    () => api.transactions.list({ search, category, sort, page, limit: PAGE_SIZE }),
    [search, category, sort, page],
  );
  const { data, loading, error, reload } = useCachedQuery(
    `transactions:${search}:${category}:${sort}:${page}`,
    fetchList,
  );

  const items = data?.items || [];
  const totalPages = data?.totalPages || 1;
  const currentPage = Math.min(page, totalPages);

  useEffect(() => {
    if (data && page > data.totalPages) setPage(data.totalPages);
  }, [data, page]);

  function updateFilter(setter) {
    return (value) => {
      setter(value);
      setPage(1);
    };
  }

  function handleReset() {
    setSearch('');
    setCategory('All');
    setSort('latest');
    setPage(1);
  }

  function openModal(tx = null) {
    setEditingId(tx ? tx.id : null);
    setNameInput(tx ? tx.name : '');
    setCatInput(tx ? tx.category : 'Groceries');
    setTypeInput(tx && tx.amount >= 0 ? 'income' : 'expense');
    setAmountInput(tx ? String(Math.abs(tx.amount)) : '');
    setDateInput(tx ? tx.date : new Date().toISOString().slice(0, 10));
    setErrors({});
    setFormError('');
    modalRef.current?.showModal();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    const parsedAmount = parseFloat(amountInput);
    if (!nameInput.trim()) nextErrors.name = 'Enter a merchant or sender name.';
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) nextErrors.amount = 'Enter an amount greater than $0.00.';
    if (!dateInput) nextErrors.occurredAt = 'Select a date.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        name: nameInput.trim(),
        category: catInput,
        type: typeInput,
        amount: parsedAmount,
        occurredAt: dateInput,
      };
      if (editingId) {
        await api.transactions.update(editingId, payload);
      } else {
        await api.transactions.create(payload);
      }
      modalRef.current?.close();
      invalidateQueries(['transactions', 'overview', 'budgets', 'bills']);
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
      await api.transactions.remove(id);
      invalidateQueries(['transactions', 'overview', 'budgets', 'bills']);
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <AppShell error={actionError || error} onRetry={reload}>
      <PageHeader
        title="Transactions"
        subtitle="Search, filter, and sort your complete ledger, ten entries per page."
        actionLabel="Add transaction"
        onAction={() => openModal()}
      />

      <section aria-label="Transactions ledger" className="card flex flex-col gap-gutter-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <SearchInput
            value={search}
            onChange={updateFilter(setSearch)}
            label="Search transactions"
            placeholder="Search merchant or category"
          />
          <div className="flex flex-wrap items-center gap-gutter-md">
            <SelectField label="Sort by" value={sort} onChange={updateFilter(setSort)} options={SORT_OPTIONS} />
            <SelectField label="Category" value={category} onChange={updateFilter(setCategory)} options={CATEGORY_OPTIONS} />
          </div>
        </div>

        {loading && !data ? (
          <StateMessage message="Loading transactions..." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="border-b border-outline-variant">
                  <tr>
                    <th scope="col" className="py-3 pr-4 font-label text-label-md text-on-surface-variant">
                      Recipient / Sender
                    </th>
                    <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-variant hidden sm:table-cell">
                      Category
                    </th>
                    <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-variant hidden md:table-cell">
                      Transaction Date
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
                  {items.map((tx) => (
                    <tr key={tx.id} className="hover:bg-surface-container-low transition-colors duration-state-change">
                      <td className="py-3.5 pr-4 font-label text-label-lg text-on-surface">{tx.name}</td>
                      <td className="py-3.5 px-4 font-body text-body-md text-on-surface-variant hidden sm:table-cell">
                        {tx.category}
                      </td>
                      <td className="py-3.5 px-4 font-body text-body-md text-on-surface-variant hidden md:table-cell">
                        {tx.label}
                      </td>
                      <td
                        className={`py-3.5 px-4 font-label text-label-lg text-right tabular-nums ${
                          tx.amount >= 0 ? 'text-secondary' : 'text-on-surface'
                        }`}
                      >
                        {fmtCurrency(tx.amount, true)}
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        <div className="inline-flex justify-end">
                          <EditDeleteButtons
                            gapClass="gap-gutter-xs"
                            onEdit={() => openModal(tx)}
                            onDelete={() => handleDelete(tx.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {items.length === 0 && (
              <div className="py-8 text-center flex flex-col items-center gap-gutter-sm">
                <p className="font-body text-body-md text-on-surface-variant">
                  No transactions match your search or category filter.
                </p>
                <button type="button" onClick={handleReset} className="btn-outline text-label-md">
                  Clear filters
                </button>
              </div>
            )}

            <nav aria-label="Transactions pagination" className="flex items-center justify-between pt-gutter-sm border-t border-outline-variant">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-outline inline-flex items-center gap-1 px-3.5 text-label-md disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  chevron_left
                </span>
                <span>Prev</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => {
                  const active = pageNumber === currentPage;
                  return (
                    <button
                      key={pageNumber}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setPage(pageNumber)}
                      className={`w-9 h-9 rounded font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        active
                          ? 'bg-primary text-on-primary'
                          : 'border border-outline-variant text-on-surface hover:bg-surface-container-low'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="btn-outline inline-flex items-center gap-1 px-3.5 text-label-md disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </nav>
          </>
        )}
      </section>

      <FormModal
        dialogRef={modalRef}
        titleId="tx-modal-title"
        title={editingId ? 'Edit transaction' : 'Add transaction'}
        subtitle="Record an income or expense entry to update your balance."
        submitLabel="Save transaction"
        submitting={submitting}
        formError={formError}
        onClose={() => modalRef.current?.close()}
        onSubmit={handleSubmit}
      >
        <FormField
          label="Recipient / Sender"
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          placeholder="e.g. Alder & Pine Groceries"
          error={errors.name}
        />
        <SelectFormField
          label="Category"
          value={catInput}
          onChange={(e) => {
            const nextCat = e.target.value;
            setCatInput(nextCat);
            if (!editingId) setTypeInput(nextCat === 'Income' ? 'income' : 'expense');
          }}
          options={CATEGORIES}
          error={errors.category}
        />
        <SelectFormField
          label="Type"
          value={typeInput}
          onChange={(e) => setTypeInput(e.target.value)}
          options={['expense', 'income']}
        />
        <FormField
          label="Amount ($)"
          type="number"
          step="0.01"
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          placeholder="e.g. 42.50"
          error={errors.amount}
        />
        <FormField
          label="Transaction Date"
          type="date"
          value={dateInput}
          onChange={(e) => setDateInput(e.target.value)}
          error={errors.occurredAt}
        />
      </FormModal>
    </AppShell>
  );
}
