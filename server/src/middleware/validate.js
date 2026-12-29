import { AppError } from './errorHandler.js';

// Validate req.body, req.params, or req.query with a Zod schema and store the parsed
// (trimmed/coerced) result back on the request so controllers always read clean data.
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
    req[source] = result.data;
    return next();
  };
}
