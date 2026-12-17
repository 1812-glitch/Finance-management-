import { z } from 'zod';

const positiveMoney = z.coerce.number().finite().positive('Enter an amount greater than $0.00.').max(1_000_000_000);
const periodString = z.string().regex(/^\d{4}-\d{2}$/, 'Period must be YYYY-MM.').optional();

export const monthQuerySchema = z.object({ month: periodString });

export const transactionListQuerySchema = z.object({
  search: z.string().trim().max(80).optional().default(''),
  category: z.string().trim().max(60).optional().default('All'),
  sort: z.enum(['latest', 'oldest', 'az', 'za', 'highest', 'lowest']).optional().default('latest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export const transactionBodySchema = z.object({
  name: z.string().trim().min(1, 'Enter a merchant or sender name.').max(80),
  category: z.string().trim().min(1, 'Select a category.').max(50),
  type: z.enum(['income', 'expense']).optional(),
  amount: z.coerce.number().finite().refine((n) => n !== 0, 'Enter a non-zero amount.'),
  occurredAt: z.string().min(1, 'Enter a transaction date.'),
});

export const budgetBodySchema = z.object({
  category: z.string().trim().min(1, 'Enter a budget category name.').max(50),
  max: positiveMoney,
});

export const potBodySchema = z.object({
  name: z.string().trim().min(1, 'Enter a pot name.').max(60),
  target: positiveMoney,
});

export const potTransferSchema = z.object({
  amount: positiveMoney,
});

export const billListQuerySchema = z.object({
  month: periodString,
  search: z.string().trim().max(80).optional().default(''),
  sort: z.enum(['latest', 'oldest', 'az', 'za', 'highest', 'lowest']).optional().default('latest'),
});

export const billBodySchema = z.object({
  title: z.string().trim().min(1, 'Enter a bill title.').max(80),
  day: z.coerce.number().int().min(1, 'Day must be between 1 and 31.').max(31, 'Day must be between 1 and 31.'),
  amount: positiveMoney,
});

export const billPaySchema = z.object({
  period: periodString,
});
