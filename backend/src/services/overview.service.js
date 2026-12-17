import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import { ApiError, getMonthRange, toDollars } from '../utils/finance.js';
import * as billService from './bill.service.js';
import * as budgetService from './budget.service.js';
import * as potService from './pot.service.js';
import * as transactionService from './transaction.service.js';

// Composes existing domain services rather than duplicating aggregation logic.
export async function getOverview(userId, month) {
  const { period, start, end } = getMonthRange(month);
  const uid = new mongoose.Types.ObjectId(userId);

  const [user, cashflowAgg, pots, txPage, budgetsData, billsData] = await Promise.all([
    User.findById(userId),
    Transaction.aggregate([
      { $match: { userId: uid, occurredAt: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: null,
          incomeCents: { $sum: { $cond: [{ $gt: ['$amountCents', 0] }, '$amountCents', 0] } },
          expenseCents: { $sum: { $cond: [{ $lt: ['$amountCents', 0] }, { $abs: '$amountCents' }, 0] } },
        },
      },
    ]),
    potService.list(userId),
    transactionService.list(userId, { page: 1, limit: 5, sort: 'latest' }),
    budgetService.listWithSpending(userId, period),
    billService.listWithStatus(userId, { month: period }),
  ]);

  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
  const cashflow = cashflowAgg[0] || { incomeCents: 0, expenseCents: 0 };

  return {
    period,
    balances: {
      current: toDollars(user.currentBalanceCents),
      monthlyIncome: toDollars(cashflow.incomeCents),
      monthlyExpenses: toDollars(cashflow.expenseCents),
    },
    totalSaved: Number(pots.reduce((sum, p) => sum + p.total, 0).toFixed(2)),
    pots,
    transactions: txPage.items,
    budgets: budgetsData.items,
    billsSummary: billsData.summary,
  };
}
