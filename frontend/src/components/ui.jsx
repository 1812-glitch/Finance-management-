import React from 'react';
import { Link } from 'react-router-dom';

export function PageHeader({ title, subtitle, actionLabel, onAction }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-gutter-md">
      <div>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          {title}
        </h1>
        <p className="font-body text-body-md text-on-surface-variant mt-1">{subtitle}</p>
      </div>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary py-2.5 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}

export function SectionHeader({ id, title, linkLabel, to }) {
  return (
    <header className="flex items-center justify-between gap-gutter-sm">
      <h2 id={id} className="font-headline text-headline-md text-on-surface">
        {title}
      </h2>
      <Link
        to={to}
        className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-2 py-1"
      >
        <span>{linkLabel}</span>
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          chevron_right
        </span>
      </Link>
    </header>
  );
}

export function SearchInput({ value, onChange, label, placeholder, widthClass = 'w-full md:w-80' }) {
  return (
    <div className={`relative flex items-center ${widthClass}`}>
      <span
        className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 pointer-events-none"
        aria-hidden="true"
      >
        search
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
        className="input-field pl-10 py-2"
      />
    </div>
  );
}

export function SelectField({ label, value, onChange, options }) {
  return (
    <label className="flex items-center gap-gutter-sm">
      <span className="font-body text-body-sm text-on-surface-variant">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="px-3 py-2 rounded bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ProgressBar({ pct, accentClass, heightClass = 'h-2.5' }) {
  return (
    <div className={`w-full ${heightClass} rounded-sm bg-surface-container-low overflow-hidden`}>
      <div className={`h-full rounded-sm ${accentClass}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EditDeleteButtons({ onEdit, onDelete, gapClass = 'gap-gutter-sm' }) {
  return (
    <div className={`flex items-center ${gapClass}`}>
      <button type="button" onClick={onEdit} className="btn-sm-outline text-on-surface">
        Edit
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="btn-sm-outline text-error hover:bg-error-container focus-visible:ring-error"
      >
        Delete
      </button>
    </div>
  );
}

export function DonutChart({ segments, headline, subtext, sizeClass = 'w-48 h-48', headlineClass = 'text-headline-lg-mobile' }) {
  return (
    <div className={`relative ${sizeClass} shrink-0 flex items-center justify-center`}>
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="46" fill="none" stroke="#E5E8EC" strokeWidth="14" />
        {segments.map((seg) => (
          <circle
            key={seg.id}
            cx="60"
            cy="60"
            r="46"
            fill="none"
            stroke={seg.stroke}
            strokeWidth="14"
            strokeDasharray={seg.dashArray}
            strokeDashoffset={seg.dashOffset}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`font-headline ${headlineClass} text-on-surface tabular-nums`}>{headline}</span>
        <span className="font-body text-body-sm text-on-surface-variant tabular-nums">{subtext}</span>
      </div>
    </div>
  );
}

export function FormModal({ dialogRef, titleId, title, subtitle, submitLabel, submitting, formError, onClose, onSubmit, children }) {
  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} className="dialog-panel">
      <header className="flex items-start justify-between gap-gutter-md mb-gutter-md">
        <div>
          <h2 id={titleId} className="font-headline text-headline-md text-on-surface">
            {title}
          </h2>
          {subtitle && <p className="font-body text-body-sm text-on-surface-variant mt-1">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            close
          </span>
        </button>
      </header>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        {formError && (
          <p role="alert" className="rounded bg-error-container text-on-error-container px-3 py-2 font-body text-body-sm">
            {formError}
          </p>
        )}
        {children}
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
          <button type="button" onClick={onClose} className="btn-outline">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">
            {submitting ? 'Saving...' : submitLabel}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

export function FormField({ label, error, ...inputProps }) {
  return (
    <label className="flex flex-col gap-gutter-xs">
      <span className="font-label text-label-md text-on-surface">{label}</span>
      <input {...inputProps} className="input-field" />
      {error && (
        <span role="alert" className="font-body text-body-sm text-error">
          {error}
        </span>
      )}
    </label>
  );
}

export function SelectFormField({ label, error, options, ...selectProps }) {
  return (
    <label className="flex flex-col gap-gutter-xs">
      <span className="font-label text-label-md text-on-surface">{label}</span>
      <select {...selectProps} className="input-field">
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      {error && (
        <span role="alert" className="font-body text-body-sm text-error">
          {error}
        </span>
      )}
    </label>
  );
}

export function StateMessage({ message, actionLabel, onAction }) {
  return (
    <div className="card py-10 text-center flex flex-col items-center gap-gutter-sm">
      <p className="font-body text-body-md text-on-surface-variant">{message}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-outline text-label-md">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
