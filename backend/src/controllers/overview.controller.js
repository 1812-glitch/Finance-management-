import * as overviewService from '../services/overview.service.js';
import { asyncHandler } from '../utils/finance.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await overviewService.getOverview(req.user.id, req.query.month);
  res.json(data);
});
