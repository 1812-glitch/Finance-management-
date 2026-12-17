import * as transactionService from '../services/transaction.service.js';
import { asyncHandler } from '../utils/finance.js';

export const listTransactions = asyncHandler(async (req, res) => {
  res.json(await transactionService.list(req.user.id, req.query));
});

export const createTransaction = asyncHandler(async (req, res) => {
  res.status(201).json(await transactionService.create(req.user.id, req.body));
});

export const updateTransaction = asyncHandler(async (req, res) => {
  res.json(await transactionService.update(req.user.id, req.params.id, req.body));
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  await transactionService.remove(req.user.id, req.params.id);
  res.status(204).end();
});
