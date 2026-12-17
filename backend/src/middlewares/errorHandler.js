import { env } from '../config/env.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint not found.' } });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    return res.status(409).json({
      error: { code: 'CONFLICT', message: `A ${field} with that value already exists.` },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Invalid resource identifier.' } });
  }

  const status = err?.status || 500;
  const code = err?.code || 'INTERNAL_ERROR';
  // Hide internal stack/database details in production responses.
  const message = status >= 500 && env.isProd ? 'An unexpected server error occurred.' : err?.message || 'Server error.';

  res.status(status).json({
    error: { code, message, ...(err?.fields ? { fields: err.fields } : {}) },
  });
}
