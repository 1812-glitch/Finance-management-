import { withTransaction } from '../config/db.js';
import { Pot } from '../models/Pot.js';
import { PotTransfer } from '../models/PotTransfer.js';
import { User } from '../models/User.js';
import { ApiError, assertObjectId, THEME_PRESETS, toCents, toDollars } from '../utils/finance.js';

function serializePot(pot) {
  return {
    id: String(pot._id),
    name: pot.name,
    total: toDollars(pot.totalCents),
    target: toDollars(pot.targetCents),
    accent: pot.accent,
    border: pot.border,
  };
}

export async function list(userId) {
  const pots = await Pot.find({ userId }).sort({ createdAt: 1 });
  return pots.map(serializePot);
}

export async function create(userId, { name, target }) {
  const count = await Pot.countDocuments({ userId });
  const preset = THEME_PRESETS[count % THEME_PRESETS.length];
  const pot = await Pot.create({
    userId,
    name,
    totalCents: 0,
    targetCents: toCents(target),
    accent: preset.accent,
    border: preset.border,
  });
  return serializePot(pot);
}

export async function update(userId, id, { name, target }) {
  assertObjectId(id, 'pot');
  const pot = await Pot.findOneAndUpdate(
    { _id: id, userId },
    { name, targetCents: toCents(target) },
    { new: true },
  );
  if (!pot) throw new ApiError(404, 'NOT_FOUND', 'Pot not found.');
  return serializePot(pot);
}

export async function remove(userId, id) {
  assertObjectId(id, 'pot');

  await withTransaction(async (session) => {
    const deleted = await Pot.findOneAndDelete({ _id: id, userId }, { session });
    if (!deleted) throw new ApiError(404, 'NOT_FOUND', 'Pot not found.');
    await PotTransfer.deleteMany({ potId: deleted._id, userId }, { session });
    // Return saved pot funds to the user's available balance when deleting a pot.
    if (deleted.totalCents > 0) {
      await User.updateOne({ _id: userId }, { $inc: { currentBalanceCents: deleted.totalCents } }, { session });
    }
  });
}

// Single atomic transfer path handles both deposits and withdrawals safely under concurrency.
export async function transfer(userId, id, type, amount) {
  assertObjectId(id, 'pot');
  const amountCents = toCents(amount);

  return withTransaction(async (session) => {
    if (type === 'deposit') {
      const user = await User.findOneAndUpdate(
        { _id: userId, currentBalanceCents: { $gte: amountCents } },
        { $inc: { currentBalanceCents: -amountCents } },
        { new: true, session },
      );
      if (!user) {
        const currentUser = await User.findById(userId).session(session);
        throw new ApiError(
          400,
          'INSUFFICIENT_BALANCE',
          `Insufficient current balance ($${toDollars(currentUser?.currentBalanceCents || 0).toFixed(2)}) for this deposit. Add an income transaction first.`,
        );
      }

      const pot = await Pot.findOneAndUpdate(
        { _id: id, userId },
        { $inc: { totalCents: amountCents } },
        { new: true, session },
      );
      if (!pot) throw new ApiError(404, 'NOT_FOUND', 'Pot not found.');

      await PotTransfer.create([{ userId, potId: pot._id, type, amountCents }], { session });
      return { pot: serializePot(pot), currentBalance: toDollars(user.currentBalanceCents) };
    }

    const pot = await Pot.findOneAndUpdate(
      { _id: id, userId, totalCents: { $gte: amountCents } },
      { $inc: { totalCents: -amountCents } },
      { new: true, session },
    );
    if (!pot) {
      const exists = await Pot.findOne({ _id: id, userId }).session(session);
      if (!exists) throw new ApiError(404, 'NOT_FOUND', 'Pot not found.');
      throw new ApiError(
        400,
        'INSUFFICIENT_POT_FUNDS',
        `Cannot withdraw more than the current pot balance ($${toDollars(exists.totalCents).toFixed(2)}).`,
      );
    }

    const user = await User.findOneAndUpdate(
      { _id: userId },
      { $inc: { currentBalanceCents: amountCents } },
      { new: true, session },
    );
    await PotTransfer.create([{ userId, potId: pot._id, type, amountCents }], { session });
    return { pot: serializePot(pot), currentBalance: toDollars(user.currentBalanceCents) };
  });
}
