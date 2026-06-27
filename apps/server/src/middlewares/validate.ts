import type { Request, Response, NextFunction } from 'express';
import { type ZodSchema, ZodError } from 'zod';

type ValidationTarget = 'body' | 'query' | 'params';

/**
 * Zod validation middleware factory.
 * Architecture rule: Every API endpoint must validate with Zod.
 */
export function validate(schema: ZodSchema, target: ValidationTarget = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[target]);

      // Replace the raw input with the parsed (coerced + stripped) output
      if (target === 'body') req.body = parsed;
      else if (target === 'query') (req as Record<string, unknown>).query = parsed;
      else if (target === 'params') (req as Record<string, unknown>).params = parsed;

      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const firstError = err.errors[0];
        res.status(422).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: firstError?.message ?? 'Validation failed',
            field: firstError?.path.join('.'),
            details: err.errors,
          },
        });
        return;
      }
      next(err);
    }
  };
}
