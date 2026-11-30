import multer from 'multer';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import { AppError } from './errorHandler.js';

export const uploadDir = path.resolve(process.cwd(), config.uploadDir);
export const courtsImagesDir = path.join(uploadDir, 'courts');
export const avatarsDir = path.join(uploadDir, 'avatars');

[courtsImagesDir, avatarsDir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/pjpeg': '.jpg',
  'image/png': '.png',
  'image/x-png': '.png',
  'image/webp': '.webp',
};

const EXTENSION_ALIASES: Record<string, string> = {
  '.jpg': '.jpg',
  '.jpeg': '.jpg',
  '.jfif': '.jpg',
  '.png': '.png',
  '.webp': '.webp',
};

const GENERIC_MIME_TYPES = new Set(['', 'application/octet-stream']);

function storedExtension(file: Express.Multer.File): string | null {
  const mime = (file.mimetype || '').toLowerCase();
  if (MIME_EXTENSIONS[mime]) return MIME_EXTENSIONS[mime];
  if (GENERIC_MIME_TYPES.has(mime)) {
    return EXTENSION_ALIASES[path.extname(file.originalname || '').toLowerCase()] ?? null;
  }
  return null;
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'avatar') {
      cb(null, avatarsDir);
    } else {
      cb(null, courtsImagesDir);
    }
  },
  filename: (req, file, cb) => {
    cb(null, `${uuidv4()}${storedExtension(file) ?? '.jpg'}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: config.maxFileSize },
  fileFilter: (req, file, cb) => {
    if (storedExtension(file)) {
      cb(null, true);
    } else {
      cb(new AppError('INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP images are allowed', 400));
    }
  },
});

/** Court images: up to 10 files under the `images` field. */
export const courtImagesUpload = upload.array('images', 10);

/** Single avatar image under the `avatar` field. */
export const avatarUpload = upload.single('avatar');
