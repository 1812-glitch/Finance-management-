import { ApiError } from '../utils/finance.js';

// Normalizes Zod validation issues into field-level messages for form UIs.
export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] ? String(issue.path[0]) : 'form';
        if (!fields[key]) fields[key] = issue.message;
      }
      return next(new ApiError(400, 'VALIDATION_ERROR', 'Please check the submitted fields.', fields));
    }
    req[target] = result.data;
    return next();
  };
}
