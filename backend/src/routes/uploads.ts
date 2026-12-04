import { Router } from 'express';
import { uploadImage } from '../controllers/uploadsController.js';
import { uploadMiddleware } from '../services/uploadService.js';

const router = Router();

router.post('/image', uploadMiddleware.single('image'), uploadImage);

export default router;
