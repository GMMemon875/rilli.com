import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { env, isCloudinaryConfigured } from '../config/env.js';

function syncCloudinaryConfig(): void {
  if (!isCloudinaryConfigured()) return;
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

syncCloudinaryConfig();

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error('Only JPG, PNG, and WebP images up to 2MB are allowed'));
      return;
    }
    cb(null, true);
  },
});

export async function storeUploadedImage(
  file: Express.Multer.File,
  folder = 'rilli-store'
): Promise<{ url: string; storage: 'cloudinary' | 'inline-validated' }> {
  if (isCloudinaryConfigured()) {
    if (env.cloudinary.apiSecret === env.cloudinary.apiKey) {
      const err = new Error(
        'Cloudinary configuration error: CLOUDINARY_API_SECRET is identical to CLOUDINARY_API_KEY. Set your actual Cloudinary API Secret from the Cloudinary Console.'
      ) as Error & { status?: number };
      err.status = 500;
      throw err;
    }
    syncCloudinaryConfig();
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder, resource_type: 'image' }, (err, res) => {
        if (err || !res) reject(err || new Error('Cloudinary upload failed'));
        else resolve(res);
      });
      stream.end(file.buffer);
    });
    return { url: result.secure_url, storage: 'cloudinary' };
  }
  const base64 = file.buffer.toString('base64');
  return {
    url: `data:${file.mimetype};base64,${base64}`,
    storage: 'inline-validated',
  };
}
