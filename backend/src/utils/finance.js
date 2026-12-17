import mongoose from 'mongoose';

export class ApiError extends Error {
  constructor(status, code, message, fields = undefined) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Integer-cent conversion prevents IEEE-754 floating-point drift on monetary sums.
export const toCents = (dollars) => Math.round(Number(dollars) * 100);
export const toDollars = (cents) => Number(((cents || 0) / 100).toFixed(2));

export function assertObjectId(id, label = 'resource') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'INVALID_ID', `Invalid ${label} ID.`);
  }
}

export function getMonthRange(period) {
  const target = /^\d{4}-\d{2}$/.test(period || '')
    ? period
    : new Date().toISOString().slice(0, 7);
  const [year, month] = target.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  return { period: target, start, end };
}

export function formatDateLabel(date) {
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export const DEFAULT_CATEGORIES = [
  { name: 'Income', accent: 'bg-secondary', border: 'border-secondary', stroke: '#3F665C' },
  { name: 'Bills', accent: 'bg-primary', border: 'border-primary', stroke: '#192830' },
  { name: 'Groceries', accent: 'bg-secondary', border: 'border-secondary', stroke: '#3F665C' },
  { name: 'Dining Out', accent: 'bg-tertiary', border: 'border-tertiary', stroke: '#8A4F3C' },
  { name: 'Entertainment', accent: 'bg-primary', border: 'border-primary', stroke: '#192830' },
  { name: 'Personal Care', accent: 'bg-warning', border: 'border-warning', stroke: '#805600' },
];

export const THEME_PRESETS = [
  { accent: 'bg-primary', border: 'border-primary', stroke: '#192830' },
  { accent: 'bg-secondary', border: 'border-secondary', stroke: '#3F665C' },
  { accent: 'bg-tertiary', border: 'border-tertiary', stroke: '#8A4F3C' },
  { accent: 'bg-warning', border: 'border-warning', stroke: '#805600' },
];
