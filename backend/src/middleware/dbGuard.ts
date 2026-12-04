import type { NextFunction, Request, Response } from 'express';
import { isDbConnected } from '../config/db.js';

export function requireDb(_req: Request, res: Response, next: NextFunction) {
  if (!isDbConnected()) {
    return res.status(503).json({
      error: 'MongoDB Atlas is not connected. Configure MONGODB_URI in backend/.env and restart the backend server.',
      code: 'DB_UNAVAILABLE',
    });
  }
  next();
}
