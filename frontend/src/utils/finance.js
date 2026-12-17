export const CATEGORIES = [
  'Income',
  'Groceries',
  'Dining Out',
  'Bills',
  'Entertainment',
  'Personal Care',
];

export const PERIOD_OPTIONS = [
  { value: '2026-12', label: 'December 2026' },
  { value: '2026-11', label: 'November 2026' },
  { value: '2027-01', label: 'January 2027' },
];

export function fmtCurrency(value, signed = false) {
  const num = Number(value) || 0;
  const formatted = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (!signed) return num < 0 ? `-$${formatted}` : `$${formatted}`;
  return num >= 0 ? `+$${formatted}` : `-$${formatted}`;
}

export function fmtPercent(value, total) {
  return total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
}

export function formatPeriodLabel(period) {
  const [year, month] = String(period).split('-').map(Number);
  if (!year || !month) return period;
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function sortItems(items, sort, { dateKey, nameKey }) {
  return [...items].sort((a, b) => {
    if (sort === 'latest') {
      return typeof a[dateKey] === 'number'
        ? b[dateKey] - a[dateKey]
        : String(b[dateKey]).localeCompare(String(a[dateKey]));
    }
    if (sort === 'oldest') {
      return typeof a[dateKey] === 'number'
        ? a[dateKey] - b[dateKey]
        : String(a[dateKey]).localeCompare(String(b[dateKey]));
    }
    if (sort === 'az') return a[nameKey].localeCompare(b[nameKey]);
    if (sort === 'za') return b[nameKey].localeCompare(a[nameKey]);
    if (sort === 'highest') return b.amount - a.amount;
    return a.amount - b.amount;
  });
}

export function buildDonutSegments(items, total, radius = 46) {
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return items.map((item) => {
    const length = total > 0 ? (item.spent / total) * circumference : 0;
    const segment = {
      id: item.id,
      stroke: item.stroke,
      dashArray: `${length.toFixed(2)} ${circumference.toFixed(2)}`,
      dashOffset: (-offset).toFixed(2),
    };
    offset += length;
    return segment;
  });
}

export function summarizeBills(bills) {
  const sum = (list) => list.reduce((acc, item) => acc + item.amount, 0);
  const paid = bills.filter((b) => b.status === 'paid');
  const upcoming = bills.filter((b) => b.status !== 'paid');
  const dueSoon = bills.filter((b) => b.status === 'due-soon');

  return {
    total: sum(bills),
    paidCount: paid.length,
    paidTotal: sum(paid),
    upcomingCount: upcoming.length,
    upcomingTotal: sum(upcoming),
    dueSoonCount: dueSoon.length,
    dueSoonTotal: sum(dueSoon),
  };
}
