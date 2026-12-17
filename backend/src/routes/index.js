import { Router } from 'express';
import authRoutes from './auth.routes.js';
import billRoutes from './bill.routes.js';
import budgetRoutes from './budget.routes.js';
import overviewRoutes from './overview.routes.js';
import potRoutes from './pot.routes.js';
import transactionRoutes from './transaction.routes.js';

const router = Router();
router.use('/auth', authRoutes);
router.use('/overview', overviewRoutes);
router.use('/transactions', transactionRoutes);
router.use('/budgets', budgetRoutes);
router.use('/pots', potRoutes);
router.use('/recurring-bills', billRoutes);

export default router;
