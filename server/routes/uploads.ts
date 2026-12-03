import { Router } from 'express';
import { storeUploadedImage, uploadMiddleware } from '../services/uploadService.ts';

const router = Router();

router.post('/image', uploadMiddleware.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded' });
    }
    const result = await storeUploadedImage(req.file, 'rilli-uploads');
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
