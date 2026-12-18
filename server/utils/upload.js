import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WebP images are permitted.'));
    }
    cb(null, true);
  },
});

export async function uploadProductImage(file) {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'kestrel-inventory-products',
          resource_type: 'image',
        },
        (error, uploaded) => {
          if (error) return reject(error);
          resolve(uploaded);
        }
      );
      stream.end(file.buffer);
    });

    return {
      imageUrl: result.secure_url,
      cloudinaryId: result.public_id,
    };
  }

  // Local safe fallback when Cloudinary credentials are not yet configured
  const ext = ALLOWED_MIME_TYPES.get(file.mimetype) || '.jpg';
  const baseDir = path.resolve(process.cwd(), 'uploads');
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }
  const safeFilename = `${crypto.randomUUID()}${ext}`;
  const resolvedPath = path.resolve(baseDir, safeFilename);
  if (!resolvedPath.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  fs.writeFileSync(resolvedPath, file.buffer);
  return {
    imageUrl: `/uploads/${safeFilename}`,
    cloudinaryId: '',
  };
}

export async function deleteProductImage(cloudinaryId) {
  if (!cloudinaryId || !isCloudinaryConfigured()) return;
  try {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    await cloudinary.uploader.destroy(cloudinaryId);
  } catch (err) {
    console.warn('Cloudinary cleanup warning:', err?.message || err);
  }
}
