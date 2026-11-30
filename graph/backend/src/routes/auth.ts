import { Router, Request, Response } from 'express';
import { db } from '../db/connection.js';
import { hashPassword, verifyPassword, validatePassword } from '../utils/password.js';
import { generateToken } from '../utils/jwt.js';
import { authMiddleware, AuthenticatedRequest, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { avatarUpload } from '../middleware/upload.js';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import type { User, UserRole } from '../types/index.js';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  avatar_url: string | null;
  phone: string | null;
  date_of_birth: string | null;
  role: string;
  preferred_sports: string;
  created_at: string;
  updated_at: string;
}

interface UserRowMinimal {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  phone: string | null;
  date_of_birth: string | null;
  role: string;
  preferred_sports: string;
  created_at: string;
  updated_at: string;
}

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  preferredSports: z.array(z.string()).default([]),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  preferredSports: z.array(z.string()).optional(),
});

router.post('/register', validateBody(registerSchema), async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone, dateOfBirth, preferredSports } = req.body;

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Password does not meet requirements',
        details: { password: passwordValidation.errors.join(', ') },
      });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(409).json({
        code: 'EMAIL_EXISTS',
        message: 'An account with this email already exists',
      });
    }

    const passwordHash = await hashPassword(password);
    const userId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, phone, date_of_birth, role, preferred_sports, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'user', ?, ?, ?)
    `).run(userId, email.toLowerCase(), passwordHash, name, phone || null, dateOfBirth || null, JSON.stringify(preferredSports), now, now);

    const user = db.prepare('SELECT id, email, name, avatar_url, phone, date_of_birth, role, preferred_sports, created_at, updated_at FROM users WHERE id = ?').get(userId) as UserRowMinimal;
    const token = generateToken(user as any);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatar_url,
        phone: user.phone,
        dateOfBirth: user.date_of_birth,
        role: user.role,
        preferredSports: JSON.parse(user.preferred_sports || '[]'),
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Registration failed' });
  }
});

router.post('/login', validateBody(loginSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as UserRow | undefined;
    if (!user) {
      return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
    }

    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
    }

    const tokenUser: User = {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatar_url ?? undefined,
      phone: user.phone ?? undefined,
      dateOfBirth: user.date_of_birth ?? undefined,
      role: user.role as UserRole,
      preferredSports: JSON.parse(user.preferred_sports || '[]'),
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    };

    const token = generateToken(tokenUser);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatar_url,
        phone: user.phone,
        dateOfBirth: user.date_of_birth,
        role: user.role,
        preferredSports: JSON.parse(user.preferred_sports || '[]'),
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Login failed' });
  }
});

router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
  res.json({ message: 'Logged out successfully' });
});

router.get('/me', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = db.prepare('SELECT id, email, name, avatar_url, phone, date_of_birth, role, preferred_sports, created_at, updated_at FROM users WHERE id = ?').get(req.user!.id) as UserRowMinimal | undefined;
    if (!user) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'User not found' });
    }
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatar_url,
        phone: user.phone,
        dateOfBirth: user.date_of_birth,
        role: user.role,
        preferredSports: JSON.parse(user.preferred_sports || '[]'),
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to get user' });
  }
});

router.patch('/users/me', authMiddleware, validateBody(updateProfileSchema), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, email, phone, dateOfBirth, preferredSports } = req.body;
    const userId = req.user!.id;

    if (email) {
      const existing = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email.toLowerCase(), userId) as { id: string } | undefined;
      if (existing) {
        return res.status(409).json({ code: 'EMAIL_EXISTS', message: 'Email already in use' });
      }
    }

    const updates: string[] = [];
    const params: any[] = [];

    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (email !== undefined) { updates.push('email = ?'); params.push(email.toLowerCase()); }
    if (phone !== undefined) { updates.push('phone = ?'); params.push(phone); }
    if (dateOfBirth !== undefined) { updates.push('date_of_birth = ?'); params.push(dateOfBirth); }
    if (preferredSports !== undefined) { updates.push('preferred_sports = ?'); params.push(JSON.stringify(preferredSports)); }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      params.push(new Date().toISOString());
      params.push(userId);

      db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    }

    const user = db.prepare('SELECT id, email, name, avatar_url, phone, date_of_birth, role, preferred_sports, created_at, updated_at FROM users WHERE id = ?').get(userId) as UserRowMinimal;
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatar_url,
        phone: user.phone,
        dateOfBirth: user.date_of_birth,
        role: user.role,
        preferredSports: JSON.parse(user.preferred_sports || '[]'),
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to update profile' });
  }
});

router.post('/users/me/avatar', authMiddleware, avatarUpload, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ code: 'NO_FILE', message: 'No file uploaded' });
    }

    const userId = req.user!.id;
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;

    db.prepare('UPDATE users SET avatar_url = ?, updated_at = ? WHERE id = ?').run(avatarUrl, new Date().toISOString(), userId);

    res.json({ avatarUrl });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to upload avatar' });
  }
});

router.delete('/users/me/avatar', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    db.prepare('UPDATE users SET avatar_url = NULL, updated_at = ? WHERE id = ?').run(new Date().toISOString(), userId);
    res.json({ message: 'Avatar removed' });
  } catch (error) {
    console.error('Delete avatar error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to delete avatar' });
  }
});


export default router;