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

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'avatar') {
      cb(null, avatarsDir);
    } else {
      cb(null, courtsImagesDir);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: config.maxFileSize },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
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
