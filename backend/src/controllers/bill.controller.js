import * as billService from '../services/bill.service.js';
import { asyncHandler } from '../utils/finance.js';

export const listBills = asyncHandler(async (req, res) => {
  res.json(await billService.listWithStatus(req.user.id, req.query));
});

export const createBill = asyncHandler(async (req, res) => {
  res.status(201).json(await billService.create(req.user.id, req.body));
});

export const updateBill = asyncHandler(async (req, res) => {
  res.json(await billService.update(req.user.id, req.params.id, req.body));
});

export const deleteBill = asyncHandler(async (req, res) => {
  await billService.remove(req.user.id, req.params.id);
  res.status(204).end();
});

export const payBill = asyncHandler(async (req, res) => {
  res.json(await billService.pay(req.user.id, req.params.id, req.body.period));
});
