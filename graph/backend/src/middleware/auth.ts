import { Request, Response, NextFunction } from 'express';
import { extractTokenFromHeader, verifyToken, TokenPayload } from '../utils/jwt.js';
import { db } from '../db/connection.js';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload & { id: string };
}

/**
 * The session token lives in an HttpOnly cookie (the browser app relies on it
 * and cannot read it), so the cookie is the primary source. The Authorization
 * header is still accepted for API clients and tests.
 */
export function extractRequestToken(req: Request): string | null {
  const headerToken = extractTokenFromHeader(req.headers.authorization);
  if (headerToken) return headerToken;

  const cookies = (req as Request & { cookies?: Record<string, string | undefined> }).cookies;
  const cookieToken = cookies?.token;
  return cookieToken ? cookieToken : null;
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractRequestToken(req);
  if (!token) {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Authentication required' });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ code: 'INVALID_TOKEN', message: 'Invalid or expired token' });
  }

  // Verify user still exists
  const user = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(payload.userId) as { id: string; email: string; role: string } | undefined;
  if (!user) {
    return res.status(401).json({ code: 'USER_NOT_FOUND', message: 'User no longer exists' });
  }

  req.user = { ...payload, id: user.id };
  next();
}

export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractRequestToken(req);
  if (!token) {
    return next();
  }

  const payload = verifyToken(token);
  if (payload) {
    const user = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(payload.userId) as { id: string; email: string; role: string } | undefined;
    if (user) {
      req.user = { ...payload, id: user.id };
    }
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Insufficient permissions' });
    }
    next();
  };
}