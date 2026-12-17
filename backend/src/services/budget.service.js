import mongoose from 'mongoose';
import { Budget } from '../models/Budget.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError, assertObjectId, formatDateLabel, getMonthRange, toCents, toDollars } from '../utils/finance.js';
import { ensureCategory } from './category.service.js';

function serializeBudget(budget, spendEntry) {
  const recent = (spendEntry?.recent || []).slice(0, 3).map((tx) => ({
    id: String(tx._id),
    name: tx.name,
    date: formatDateLabel(tx.occurredAt),
    amount: toDollars(tx.amountCents),
  }));

  return {
    id: String(budget._id),
    category: budget.category,
    max: toDollars(budget.maxCents),
    spent: toDollars(Math.abs(spendEntry?.spentCents || 0)),
    accent: budget.accent,
    border: budget.border,
    stroke: budget.stroke,
    recent,
  };
}

export async function listWithSpending(userId, period) {
  const { period: resolvedPeriod, start, end } = getMonthRange(period);
  const uid = new mongoose.Types.ObjectId(userId);

  const [budgets, spendingAgg] = await Promise.all([
    Budget.find({ userId }).sort({ createdAt: 1 }),
    // Aggregates monthly category expenses and top 3 recent charges in one DB round-trip.
    Transaction.aggregate([
      { $match: { userId: uid, occurredAt: { $gte: start, $lt: end }, amountCents: { $lt: 0 } } },
      { $sort: { occurredAt: -1, _id: -1 } },
      {
        $group: {
          _id: '$categoryName',
          spentCents: { $sum: '$amountCents' },
          recent: { $push: { _id: '$_id', name: '$name', occurredAt: '$occurredAt', amountCents: '$amountCents' } },
        },
      },
    ]),
  ]);

  const byCategory = new Map(spendingAgg.map((row) => [row._id, row]));
  return {
    period: resolvedPeriod,
    items: budgets.map((b) => serializeBudget(b, byCategory.get(b.category))),
  };
}

export async function create(userId, { category, max }) {
  const cat = await ensureCategory(userId, category);
  const budget = await Budget.create({
    userId,
    categoryId: cat._id,
    category: cat.name,
    maxCents: toCents(max),
    accent: cat.accent,
    border: cat.border,
    stroke: cat.stroke,
  });
  return serializeBudget(budget, null);
}

export async function update(userId, id, { category, max }) {
  assertObjectId(id, 'budget');
  const cat = await ensureCategory(userId, category);
  const updated = await Budget.findOneAndUpdate(
    { _id: id, userId },
    { categoryId: cat._id, category: cat.name, maxCents: toCents(max), accent: cat.accent, border: cat.border, stroke: cat.stroke },
    { new: true },
  );
  if (!updated) throw new ApiError(404, 'NOT_FOUND', 'Budget not found.');
  return serializeBudget(updated, null);
}

export async function remove(userId, id) {
  assertObjectId(id, 'budget');
  const deleted = await Budget.findOneAndDelete({ _id: id, userId });
  if (!deleted) throw new ApiError(404, 'NOT_FOUND', 'Budget not found.');
}
