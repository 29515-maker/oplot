import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/auth-utils.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export interface DbUser {
  id: number;
  uid: string;
  email: string | null;
  phone: string | null;
  name: string;
  role: string;
  points: number;
}

export interface AuthRequest extends Request {
  dbUser?: DbUser;
}

const DEFAULT_ADMIN_EMAIL = 'mmmate.m4@gmail.com';

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (configured && normalized === configured) return true;
  return normalized === DEFAULT_ADMIN_EMAIL;
}

async function resolveUserFromToken(token: string): Promise<DbUser | null> {
  // 1. Check custom HMAC session token (email/phone + password or admin bootstrap)
  if (token.startsWith('pt.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        phone: users.phone,
        name: users.name,
        role: users.role,
        points: users.points,
      })
      .from(users)
      .where(eq(users.uid, payload.uid))
      .limit(1);
    return rows[0] || null;
  }

  // 2. Verify Firebase Auth ID Token
  const decoded = await adminAuth.verifyIdToken(token);
  const email = decoded.email || null;
  const displayName = decoded.name || email?.split('@')[0] || 'สมาชิกไผ่ทอง';
  const shouldBeAdmin = isAdminEmail(email);

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, decoded.uid))
    .limit(1);

  if (existing[0]) {
    if (shouldBeAdmin && existing[0].role !== 'admin') {
      const updated = await db
        .update(users)
        .set({ role: 'admin', email: email || existing[0].email })
        .where(eq(users.id, existing[0].id))
        .returning({
          id: users.id,
          uid: users.uid,
          email: users.email,
          phone: users.phone,
          name: users.name,
          role: users.role,
          points: users.points,
        });
      return updated[0];
    }
    return {
      id: existing[0].id,
      uid: existing[0].uid,
      email: existing[0].email,
      phone: existing[0].phone,
      name: existing[0].name,
      role: existing[0].role,
      points: existing[0].points,
    };
  }

  const inserted = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      name: displayName,
      role: shouldBeAdmin ? 'admin' : 'customer',
      points: 0,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
        name: displayName,
      },
    })
    .returning({
      id: users.id,
      uid: users.uid,
      email: users.email,
      phone: users.phone,
      name: users.name,
      role: users.role,
      points: users.points,
    });

  return inserted[0] || null;
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return next();

  try {
    const dbUser = await resolveUserFromToken(token);
    if (dbUser) req.dbUser = dbUser;
  } catch (err) {
    console.warn('Optional auth token invalid or expired:', err);
  }
  return next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนทำรายการ' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'ไม่พบโทเคนยืนยันตัวตน' });
  }

  try {
    const dbUser = await resolveUserFromToken(token);
    if (!dbUser) {
      return res.status(401).json({ error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
    }
    req.dbUser = dbUser;
    return next();
  } catch (err) {
    console.error('Auth verification failed:', err);
    return res.status(401).json({ error: 'การยืนยันตัวตนไม่ถูกต้อง' });
  }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.dbUser || req.dbUser.role !== 'admin') {
    return res
      .status(403)
      .json({ error: 'เฉพาะบัญชีผู้ดูแลร้าน (นายไผ่ทอง) เท่านั้นที่เข้าถึงส่วนนี้ได้' });
  }
  return next();
};
