import { Request, Response, NextFunction } from 'express';
import type { ApiError } from '../types/index.js';
import { ZodError } from 'zod';
import multer from 'multer';

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number = 400,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  console.error('Error:', err);

  if (err instanceof AppError) {
    return res.status(err.status).json({
      code: err.code,
      message: err.message,
      details: err.details,
    });
  }

  if (err instanceof ZodError) {
    const details: Record<string, string> = {};
    // Zod v4 uses issues array instead of errors
    const issues = (err as any).issues || (err as any).errors || [];
    issues.forEach((e: any) => {
      const path = e.path?.join('.') || 'unknown';
      details[path] = e.message;
    });
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Invalid request data',
      details,
    });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        code: 'FILE_TOO_LARGE',
        message: 'File size exceeds the maximum allowed limit',
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        code: 'TOO_MANY_IMAGES',
        message: 'Too many files were sent. Maximum 10 images per court',
      });
    }
    return res.status(400).json({
      code: 'UPLOAD_ERROR',
      message: 'The upload could not be processed. Try again with a JPEG, PNG or WebP image',
    });
  }

  // Default error
  return res.status(500).json({
    code: 'INTERNAL_ERROR',
    message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
  });
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    code: 'NOT_FOUND',
    message: `Route ${req.method} ${req.path} not found`,
  });
}