import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthUser, UserRole } from '../types';
import { getMysqlPool } from '../database/mysql';

const JWT_SECRET = process.env.JWT_SECRET || 'greengate_secret_jwt_key_2026_super_secure';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

// Tracks revoked user sessions (after account deletion or explicit logout)
// Map stores epoch ms before which all issued tokens for that userId are invalid.
const revokedBeforeMap = new Map<string, number>();

export function revokeUserTokens(userId: string, beforeMs: number = Date.now()): void {
  if (!userId) return;
  revokedBeforeMap.set(userId, beforeMs);
  // Prune entries older than 8 days (JWT TTL is 7d) to keep memory bounded
  if (revokedBeforeMap.size > 2000) {
    const cutoff = Date.now() - 8 * 24 * 60 * 60 * 1000;
    for (const [uid, ts] of revokedBeforeMap.entries()) {
      if (ts < cutoff) revokedBeforeMap.delete(uid);
    }
  }
}

export function isUserTokenRevoked(userId: string, iatSeconds?: number): boolean {
  const revokedAt = revokedBeforeMap.get(userId);
  if (!revokedAt) return false;
  if (!iatSeconds) return true;
  // Convert JWT iat (seconds, integer floored) to inclusive ms bound:
  // Any token whose second-level iat is strictly before or equal to the revocation second is rejected.
  return iatSeconds * 1000 <= revokedAt;
}

export function clearRevokedTokensCache(): void {
  revokedBeforeMap.clear();
}

export function generateToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
}

export async function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  // Support both Header 'Authorization: Bearer <token>' and Query param '?token=<token>' (for img tags)
  const authHeader = req.headers['authorization'];
  let token = authHeader && authHeader.split(' ')[1];

  if (!token && typeof req.query.token === 'string') {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication token required' },
    });
  }

  let decoded: AuthUser & { iat?: number; exp?: number };
  try {
    decoded = jwt.verify(token, JWT_SECRET) as AuthUser & { iat?: number; exp?: number };
  } catch (_) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid or expired authentication token' },
    });
  }

  if (!decoded || !decoded.id || !decoded.role) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid token payload' },
    });
  }

  if (isUserTokenRevoked(decoded.id, decoded.iat)) {
    return res.status(401).json({
      success: false,
      error: { code: 'SESSION_REVOKED', message: 'Session is no longer valid. Please sign in again.' },
    });
  }

  try {
    const pool = await getMysqlPool();
    if (pool) {
      const [rows]: any = await pool.query(
        'SELECT id, name, mobile, email, role, society_id, status, deleted_at, token_valid_after FROM users WHERE id = ? LIMIT 1',
        [decoded.id]
      );
      if (!rows || rows.length === 0) {
        return res.status(401).json({
          success: false,
          error: { code: 'SESSION_REVOKED', message: 'Account not found or deleted. Please sign in again.' },
        });
      }

      const dbUser = rows[0];
      if (String(dbUser.status || '').toUpperCase() !== 'ACTIVE' || dbUser.deleted_at) {
        return res.status(401).json({
          success: false,
          error: { code: 'SESSION_REVOKED', message: 'Account is inactive or deleted. Please sign in again.' },
        });
      }

      if (dbUser.token_valid_after && decoded.iat) {
        const validAfterSec = Math.floor(new Date(dbUser.token_valid_after).getTime() / 1000);
        if (decoded.iat < validAfterSec) {
          return res.status(401).json({
            success: false,
            error: { code: 'SESSION_REVOKED', message: 'Session expired or logged out. Please sign in again.' },
          });
        }
      }

      req.user = {
        ...decoded,
        name: dbUser.name || decoded.name,
        mobile: dbUser.mobile || decoded.mobile,
        email: dbUser.email || decoded.email,
        role: dbUser.role || decoded.role,
        societyId: dbUser.role === 'SUPER_ADMIN' ? undefined : (dbUser.society_id || decoded.societyId),
      };
      return next();
    }
  } catch (err: any) {
    console.error('[AuthMiddleware] Database session check error:', err?.message || err);
    return res.status(503).json({
      success: false,
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Authentication verification temporarily unavailable' },
    });
  }

  req.user = decoded;
  return next();
}

export function authorizeRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userRole = String(req.user?.role || '').toUpperCase();
    const allowed = roles.map(r => String(r).toUpperCase());
    if (!req.user || !allowed.includes(userRole)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: `Access denied. Requires role: ${roles.join(', ')}` },
      });
    }
    next();
  };
}

export function requireSocietyId(req: AuthenticatedRequest, res: Response): string | null {
  const societyId = req.user?.societyId;
  if (!societyId || !String(societyId).trim()) {
    res.status(403).json({
      success: false,
      error: {
        code: 'SOCIETY_CONTEXT_REQUIRED',
        message: 'Valid society context is required for this operation.',
      },
    });
    return null;
  }
  return String(societyId).trim();
}


