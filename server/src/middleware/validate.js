import { AppError } from './errorHandler.js';

// Validate req.body, req.params, or req.query with a Zod schema.
// In Express 5 req.query is a read-only getter, so validated query params are stored
// on req.validatedQuery while body/params are written back to req[source].
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(400, 'VALIDATION_ERROR', 'Please check your input.', details));
    }
    if (source === 'query') {
      req.validatedQuery = result.data;
    } else {
      req[source] = result.data;
    }
    return next();
  };
}
