import type { NextFunction, Request, Response } from 'express';
import { storeUploadedImage } from '../services/uploadService.js';

export async function uploadImage(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded' });
    }
    const result = await storeUploadedImage(req.file, 'rilli-uploads');
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}
