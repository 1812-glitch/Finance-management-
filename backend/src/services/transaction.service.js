import { withTransaction } from '../config/db.js';
import { BillPayment } from '../models/BillPayment.js';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import { ApiError, assertObjectId, formatDateLabel, toCents, toDollars } from '../utils/finance.js';
import { ensureCategory } from './category.service.js';

const SORT_MAP = {
  latest: { occurredAt: -1, _id: -1 },
  oldest: { occurredAt: 1, _id: 1 },
  az: { name: 1, _id: 1 },
  za: { name: -1, _id: -1 },
  highest: { amountCents: -1, _id: -1 },
  lowest: { amountCents: 1, _id: 1 },
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function serializeTransaction(tx) {
  return {
    id: String(tx._id),
    name: tx.name,
    category: tx.categoryName,
    date: tx.occurredAt.toISOString().slice(0, 10),
    label: formatDateLabel(tx.occurredAt),
    amount: toDollars(tx.amountCents),
  };
}

function resolveSignedCents(amount, type) {
  const absCents = Math.abs(toCents(amount));
  if (absCents === 0) throw new ApiError(400, 'INVALID_AMOUNT', 'Amount must be greater than $0.00.');
  if (type === 'expense') return -absCents;
  if (type === 'income') return absCents;
  return toCents(amount);
}

export async function list(userId, { search = '', category = 'All', sort = 'latest', page = 1, limit = 10 }) {
  const filter = { userId };
  if (category && category !== 'All') filter.categoryName = category;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { categoryName: regex }];
  }

  const sortOrder = SORT_MAP[sort] || SORT_MAP.latest;
  const skip = (page - 1) * limit;

  const [docs, total] = await Promise.all([
    Transaction.find(filter).sort(sortOrder).skip(skip).limit(limit),
    Transaction.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeTransaction),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function create(userId, { name, category, type, amount, occurredAt }) {
  const amountCents = resolveSignedCents(amount, type);
  const parsedDate = new Date(occurredAt);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid transaction date.', { occurredAt: 'Enter a valid date.' });
  }

  const tx = await withTransaction(async (session) => {
    const cat = await ensureCategory(userId, category, session);
    const [created] = await Transaction.create(
      [{ userId, categoryId: cat._id, categoryName: cat.name, name, amountCents, occurredAt: parsedDate }],
      { session },
    );
    await User.updateOne({ _id: userId }, { $inc: { currentBalanceCents: amountCents } }, { session });
    return created;
  });

  return serializeTransaction(tx);
}

export async function update(userId, id, { name, category, type, amount, occurredAt }) {
  assertObjectId(id, 'transaction');
  const nextAmountCents = resolveSignedCents(amount, type);
  const parsedDate = new Date(occurredAt);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid transaction date.', { occurredAt: 'Enter a valid date.' });
  }

  const updated = await withTransaction(async (session) => {
    const existing = await Transaction.findOne({ _id: id, userId }).session(session);
    if (!existing) throw new ApiError(404, 'NOT_FOUND', 'Transaction not found.');

    const cat = await ensureCategory(userId, category, session);
    const deltaCents = nextAmountCents - existing.amountCents;

    existing.name = name;
    existing.categoryId = cat._id;
    existing.categoryName = cat.name;
    existing.amountCents = nextAmountCents;
    existing.occurredAt = parsedDate;
    await existing.save({ session });

    if (deltaCents !== 0) {
      await User.updateOne({ _id: userId }, { $inc: { currentBalanceCents: deltaCents } }, { session });
    }
    return existing;
  });

  return serializeTransaction(updated);
}

export async function remove(userId, id) {
  assertObjectId(id, 'transaction');

  await withTransaction(async (session) => {
    const deleted = await Transaction.findOneAndDelete({ _id: id, userId }, { session });
    if (!deleted) throw new ApiError(404, 'NOT_FOUND', 'Transaction not found.');
    await BillPayment.deleteMany({ transactionId: deleted._id, userId }, { session });
    await User.updateOne({ _id: userId }, { $inc: { currentBalanceCents: -deleted.amountCents } }, { session });
  });
}
