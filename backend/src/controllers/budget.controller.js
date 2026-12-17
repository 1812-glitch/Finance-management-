import * as budgetService from '../services/budget.service.js';
import { asyncHandler } from '../utils/finance.js';

export const listBudgets = asyncHandler(async (req, res) => {
  res.json(await budgetService.listWithSpending(req.user.id, req.query.month));
});

export const createBudget = asyncHandler(async (req, res) => {
  res.status(201).json(await budgetService.create(req.user.id, req.body));
});

export const updateBudget = asyncHandler(async (req, res) => {
  res.json(await budgetService.update(req.user.id, req.params.id, req.body));
});

export const deleteBudget = asyncHandler(async (req, res) => {
  await budgetService.remove(req.user.id, req.params.id);
  res.status(204).end();
});
