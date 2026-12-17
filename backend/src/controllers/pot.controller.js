import * as authService from '../services/auth.service.js';
import * as potService from '../services/pot.service.js';
import { asyncHandler } from '../utils/finance.js';

export const listPots = asyncHandler(async (req, res) => {
  const [items, user] = await Promise.all([potService.list(req.user.id), authService.getMe(req.user.id)]);
  res.json({ items, currentBalance: user.currentBalance });
});

export const createPot = asyncHandler(async (req, res) => {
  res.status(201).json(await potService.create(req.user.id, req.body));
});

export const updatePot = asyncHandler(async (req, res) => {
  res.json(await potService.update(req.user.id, req.params.id, req.body));
});

export const deletePot = asyncHandler(async (req, res) => {
  await potService.remove(req.user.id, req.params.id);
  res.status(204).end();
});

export const depositPot = asyncHandler(async (req, res) => {
  res.json(await potService.transfer(req.user.id, req.params.id, 'deposit', req.body.amount));
});

export const withdrawPot = asyncHandler(async (req, res) => {
  res.json(await potService.transfer(req.user.id, req.params.id, 'withdraw', req.body.amount));
});
