import { Router } from 'express';
import * as ctrl from '../controllers/transaction.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { transactionBodySchema, transactionListQuerySchema } from '../validators/finance.validator.js';

const router = Router();
router.use(requireAuth);
router.get('/', validate(transactionListQuerySchema, 'query'), ctrl.listTransactions);
router.post('/', validate(transactionBodySchema), ctrl.createTransaction);
router.patch('/:id', validate(transactionBodySchema), ctrl.updateTransaction);
router.delete('/:id', ctrl.deleteTransaction);

export default router;
