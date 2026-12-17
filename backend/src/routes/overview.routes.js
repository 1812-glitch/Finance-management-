import { Router } from 'express';
import { getOverview } from '../controllers/overview.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { monthQuerySchema } from '../validators/finance.validator.js';

const router = Router();
router.use(requireAuth);
router.get('/', validate(monthQuerySchema, 'query'), getOverview);

export default router;
