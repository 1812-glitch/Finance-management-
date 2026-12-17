import { Router } from 'express';
import * as ctrl from '../controllers/budget.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { budgetBodySchema, monthQuerySchema } from '../validators/finance.validator.js';

const router = Router();
router.use(requireAuth);
router.get('/', validate(monthQuerySchema, 'query'), ctrl.listBudgets);
router.post('/', validate(budgetBodySchema), ctrl.createBudget);
router.patch('/:id', validate(budgetBodySchema), ctrl.updateBudget);
router.delete('/:id', ctrl.deleteBudget);

export default router;
