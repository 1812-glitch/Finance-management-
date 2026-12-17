import { Router } from 'express';
import * as ctrl from '../controllers/pot.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { potBodySchema, potTransferSchema } from '../validators/finance.validator.js';

const router = Router();
router.use(requireAuth);
router.get('/', ctrl.listPots);
router.post('/', validate(potBodySchema), ctrl.createPot);
router.patch('/:id', validate(potBodySchema), ctrl.updatePot);
router.delete('/:id', ctrl.deletePot);
router.post('/:id/deposit', validate(potTransferSchema), ctrl.depositPot);
router.post('/:id/withdraw', validate(potTransferSchema), ctrl.withdrawPot);

export default router;
