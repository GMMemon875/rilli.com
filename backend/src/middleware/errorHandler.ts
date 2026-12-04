import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error('[API Error]', err?.message || err);
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.issues[0]?.message || 'Invalid input' });
  }
  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource identifier' });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: 'A record with this unique value already exists' });
  }
  const status = typeof err?.status === 'number' ? err.status : 500;
  res.status(status).json({ error: err?.message || 'Internal server error' });
}
