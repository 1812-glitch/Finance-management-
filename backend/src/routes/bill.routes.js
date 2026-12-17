import { Router } from 'express';
import * as ctrl from '../controllers/bill.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { billBodySchema, billListQuerySchema, billPaySchema } from '../validators/finance.validator.js';

const router = Router();
router.use(requireAuth);
router.get('/', validate(billListQuerySchema, 'query'), ctrl.listBills);
router.post('/', validate(billBodySchema), ctrl.createBill);
router.patch('/:id', validate(billBodySchema), ctrl.updateBill);
router.delete('/:id', ctrl.deleteBill);
router.post('/:id/pay', validate(billPaySchema), ctrl.payBill);

export default router;
