import React, { useCallback, useRef, useState } from 'react';
import { AppShell } from '../components/AppShell';
import {
  EditDeleteButtons,
  FormField,
  FormModal,
  PageHeader,
  ProgressBar,
  StateMessage,
} from '../components/ui';
import { api, invalidateQueries, useCachedQuery } from '../services/api';
import { fmtCurrency, fmtPercent } from '../utils/finance';

export default function Pots() {
  const fetchPots = useCallback(() => api.pots.list(), []);
  const { data, loading, error, reload } = useCachedQuery('pots', fetchPots);
  const pots = data?.items || [];
  const availableBalance = data?.currentBalance;

  const [editingId, setEditingId] = useState(null);
  const [nameInput, setNameInput] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [potErrors, setPotErrors] = useState({});
  const [potFormError, setPotFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  const [fundsPotId, setFundsPotId] = useState(null);
  const [fundsMode, setFundsMode] = useState('add');
  const [fundsInput, setFundsInput] = useState('');
  const [fundsError, setFundsError] = useState('');
  const [fundsFormError, setFundsFormError] = useState('');

  const potModalRef = useRef(null);
  const fundsModalRef = useRef(null);
  const activeFundsPot = pots.find((p) => p.id === fundsPotId) ?? null;

  function openPotModal(pot = null) {
    setEditingId(pot ? pot.id : null);
    setNameInput(pot ? pot.name : '');
    setTargetInput(pot ? String(pot.target) : '');
    setPotErrors({});
    setPotFormError('');
    potModalRef.current?.showModal();
  }

  function openFundsModal(potId, mode) {
    setFundsPotId(potId);
    setFundsMode(mode);
    setFundsInput('');
    setFundsError('');
    setFundsFormError('');
    fundsModalRef.current?.showModal();
  }

  async function handlePotSubmit(e) {
    e.preventDefault();
    const name = nameInput.trim();
    const target = parseFloat(targetInput);
    const nextErrors = {};

    if (!name) nextErrors.name = 'Enter a pot name.';
    if (Number.isNaN(target) || target <= 0) nextErrors.target = 'Enter a target greater than $0.00.';

    setPotErrors(nextErrors);
    setPotFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      if (editingId) {
        await api.pots.update(editingId, { name, target });
      } else {
        await api.pots.create({ name, target });
      }
      potModalRef.current?.close();
      invalidateQueries(['pots', 'overview']);
    } catch (err) {
      setPotFormError(err.message);
      if (err.fields) setPotErrors(err.fields);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFundsSubmit(e) {
    e.preventDefault();
    if (!activeFundsPot) return;

    const amount = parseFloat(fundsInput);
    setFundsFormError('');
    if (Number.isNaN(amount) || amount <= 0) {
      setFundsError('Enter an amount greater than $0.00.');
      return;
    }
    if (fundsMode === 'withdraw' && amount > activeFundsPot.total) {
      setFundsError(`Cannot withdraw more than the current pot balance (${fmtCurrency(activeFundsPot.total)}).`);
      return;
    }

    setSubmitting(true);
    try {
      if (fundsMode === 'add') {
        await api.pots.deposit(activeFundsPot.id, amount);
      } else {
        await api.pots.withdraw(activeFundsPot.id, amount);
      }
      fundsModalRef.current?.close();
      invalidateQueries(['pots', 'overview']);
    } catch (err) {
      setFundsFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    setActionError('');
    try {
      await api.pots.remove(id);
      invalidateQueries(['pots', 'overview']);
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <AppShell error={actionError || error} onRetry={reload}>
      <PageHeader
        title="Pots"
        subtitle="Set dedicated savings targets, add deposits, or withdraw funds anytime."
        actionLabel="Add new pot"
        onAction={() => openPotModal()}
      />

      {loading && !data ? (
        <StateMessage message="Loading savings pots..." />
      ) : pots.length === 0 ? (
        <StateMessage
          message="No savings pots yet. Create your first pot to set money aside toward a goal."
          actionLabel="Add new pot"
          onAction={() => openPotModal()}
        />
      ) : (
        <section aria-label="Savings pots" className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
          {pots.map((pot) => {
            const pct = fmtPercent(pot.total, pot.target);
            return (
              <article key={pot.id} className="card flex flex-col justify-between gap-gutter-md h-full">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span className={`w-3 h-3 rounded-full ${pot.accent}`} aria-hidden="true" />
                    <h2 className="font-headline text-headline-sm text-on-surface">{pot.name}</h2>
                  </div>
                  <EditDeleteButtons
                    gapClass="gap-gutter-xs"
                    onEdit={() => openPotModal(pot)}
                    onDelete={() => handleDelete(pot.id)}
                  />
                </header>

                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-baseline justify-between">
                    <span className="font-body text-body-sm text-on-surface-variant">Total saved</span>
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {fmtCurrency(pot.total)}
                    </span>
                  </div>
                  <ProgressBar pct={pct} accentClass={pot.accent} />
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums">{pct}%</span>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      Target of {fmtCurrency(pot.target)}
                    </span>
                  </div>
                </div>

                <footer className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
                  {[
                    { mode: 'add', label: '+ Add money' },
                    { mode: 'withdraw', label: 'Withdraw' },
                  ].map(({ mode, label }) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => openFundsModal(pot.id, mode)}
                      className="px-4 py-2.5 rounded bg-surface-container-low text-on-surface font-label text-label-lg hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {label}
                    </button>
                  ))}
                </footer>
              </article>
            );
          })}
        </section>
      )}

      <FormModal
        dialogRef={potModalRef}
        titleId="pot-modal-title"
        title={editingId ? 'Edit pot' : 'Add new pot'}
        subtitle="Create a savings pot to track progress toward a goal."
        submitLabel="Save pot"
        submitting={submitting}
        formError={potFormError}
        onClose={() => potModalRef.current?.close()}
        onSubmit={handlePotSubmit}
      >
        <FormField
          label="Pot name"
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          placeholder="e.g. Kyoto Sabbatical"
          error={potErrors.name}
        />
        <FormField
          label="Target ($)"
          type="number"
          step="0.01"
          value={targetInput}
          onChange={(e) => setTargetInput(e.target.value)}
          placeholder="e.g. 3000.00"
          error={potErrors.target}
        />
      </FormModal>

      <FormModal
        dialogRef={fundsModalRef}
        titleId="funds-modal-title"
        title={
          activeFundsPot
            ? `${fundsMode === 'add' ? 'Add to ' : 'Withdraw from '}${activeFundsPot.name}`
            : 'Add to pot'
        }
        subtitle={
          activeFundsPot
            ? `Pot balance: ${fmtCurrency(activeFundsPot.total)} of ${fmtCurrency(activeFundsPot.target)} target.${
                fundsMode === 'add' && availableBalance !== undefined
                  ? ` Available balance: ${fmtCurrency(availableBalance)}.`
                  : ''
              }`
            : ''
        }
        submitLabel={fundsMode === 'add' ? 'Confirm addition' : 'Confirm withdrawal'}
        submitting={submitting}
        formError={fundsFormError}
        onClose={() => fundsModalRef.current?.close()}
        onSubmit={handleFundsSubmit}
      >
        <FormField
          label="Amount ($)"
          type="number"
          step="0.01"
          value={fundsInput}
          onChange={(e) => setFundsInput(e.target.value)}
          placeholder="e.g. 150.00"
          error={fundsError}
        />
      </FormModal>
    </AppShell>
  );
}
