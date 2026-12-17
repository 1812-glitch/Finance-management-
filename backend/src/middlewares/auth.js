import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/finance.js';

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Authentication required.'));
  }

  try {
    const payload = jwt.verify(token, env.jwtAccessSecret);
    req.user = { id: payload.sub };
    return next();
  } catch {
    return next(new ApiError(401, 'TOKEN_INVALID', 'Access token is invalid or expired.'));
  }
}
