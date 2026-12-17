import { withTransaction } from '../config/db.js';
import { BillPayment } from '../models/BillPayment.js';
import { RecurringBill } from '../models/RecurringBill.js';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import { ApiError, assertObjectId, getMonthRange, toCents, toDollars } from '../utils/finance.js';
import { ensureCategory } from './category.service.js';

function ordinalDay(day) {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  if (day % 10 === 1) return `${day}st`;
  if (day % 10 === 2) return `${day}nd`;
  if (day % 10 === 3) return `${day}rd`;
  return `${day}th`;
}

function resolveBillStatus(day, isPaid, period) {
  if (isPaid) return 'paid';
  const currentPeriod = new Date().toISOString().slice(0, 7);
  if (period < currentPeriod) return 'due-soon';
  if (period > currentPeriod) return 'upcoming';
  const today = new Date().getUTCDate();
  return day <= today + 5 ? 'due-soon' : 'upcoming';
}

function serializeBill(bill, isPaid, period) {
  return {
    id: String(bill._id),
    title: bill.title,
    day: bill.day,
    due: `Monthly - ${ordinalDay(bill.day)}`,
    status: resolveBillStatus(bill.day, isPaid, period),
    amount: toDollars(bill.amountCents),
  };
}

export async function listWithStatus(userId, { month, search = '', sort = 'latest' } = {}) {
  const { period } = getMonthRange(month);
  const [bills, payments] = await Promise.all([
    RecurringBill.find({ userId, isActive: true }),
    BillPayment.find({ userId, period }),
  ]);

  const paidIds = new Set(payments.map((p) => String(p.recurringBillId)));
  const allItems = bills.map((b) => serializeBill(b, paidIds.has(String(b._id)), period));

  const sum = (list) => Number(list.reduce((acc, item) => acc + item.amount, 0).toFixed(2));
  const paid = allItems.filter((b) => b.status === 'paid');
  const upcoming = allItems.filter((b) => b.status !== 'paid');
  const dueSoon = allItems.filter((b) => b.status === 'due-soon');

  const q = search.trim().toLowerCase();
  const visible = allItems.filter((b) => !q || b.title.toLowerCase().includes(q));
  visible.sort((a, b) => {
    if (sort === 'latest') return b.day - a.day;
    if (sort === 'oldest') return a.day - b.day;
    if (sort === 'az') return a.title.localeCompare(b.title);
    if (sort === 'za') return b.title.localeCompare(a.title);
    if (sort === 'highest') return b.amount - a.amount;
    return a.amount - b.amount;
  });

  return {
    period,
    summary: {
      total: sum(allItems),
      paidCount: paid.length,
      paidTotal: sum(paid),
      upcomingCount: upcoming.length,
      upcomingTotal: sum(upcoming),
      dueSoonCount: dueSoon.length,
      dueSoonTotal: sum(dueSoon),
    },
    items: visible,
  };
}

export async function create(userId, { title, day, amount }) {
  const cat = await ensureCategory(userId, 'Bills');
  const bill = await RecurringBill.create({
    userId,
    title,
    categoryId: cat._id,
    day,
    amountCents: toCents(amount),
  });
  return serializeBill(bill, false, getMonthRange().period);
}

export async function update(userId, id, { title, day, amount }) {
  assertObjectId(id, 'recurring bill');
  const bill = await RecurringBill.findOneAndUpdate(
    { _id: id, userId },
    { title, day, amountCents: toCents(amount) },
    { new: true },
  );
  if (!bill) throw new ApiError(404, 'NOT_FOUND', 'Recurring bill not found.');
  return serializeBill(bill, false, getMonthRange().period);
}

export async function remove(userId, id) {
  assertObjectId(id, 'recurring bill');
  await withTransaction(async (session) => {
    const deleted = await RecurringBill.findOneAndDelete({ _id: id, userId }, { session });
    if (!deleted) throw new ApiError(404, 'NOT_FOUND', 'Recurring bill not found.');
    await BillPayment.deleteMany({ recurringBillId: deleted._id, userId }, { session });
  });
}

export async function pay(userId, id, periodInput) {
  assertObjectId(id, 'recurring bill');
  const { period } = getMonthRange(periodInput);

  return withTransaction(async (session) => {
    const bill = await RecurringBill.findOne({ _id: id, userId }).session(session);
    if (!bill) throw new ApiError(404, 'NOT_FOUND', 'Recurring bill not found.');

    const billsCat = await ensureCategory(userId, 'Bills', session);
    const [year, month] = period.split('-').map(Number);
    const clampedDay = Math.min(bill.day, new Date(Date.UTC(year, month, 0)).getUTCDate());
    const occurredAt = new Date(Date.UTC(year, month - 1, clampedDay));

    const [tx] = await Transaction.create(
      [{
        userId,
        categoryId: billsCat._id,
        categoryName: billsCat.name,
        name: bill.title,
        amountCents: -bill.amountCents,
        occurredAt,
        recurringBillId: bill._id,
      }],
      { session },
    );

    await BillPayment.create(
      [{ userId, recurringBillId: bill._id, period, transactionId: tx._id }],
      { session },
    );
    await User.updateOne({ _id: userId }, { $inc: { currentBalanceCents: -bill.amountCents } }, { session });

    return serializeBill(bill, true, period);
  });
}
