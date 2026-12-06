import { Router, type Request } from 'express';
import { asyncHandler } from '../asyncHandler.js';
import { db } from '../db.js';
import {
  getSessionFromRequest,
  hashPassword,
  requireAdmin,
  SESSION_COOKIE_NAME,
  signToken,
  verifyPassword,
  type AuthenticatedRequest,
} from '../auth.js';

const router = Router();

function isSecureRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await db.get<{
      id: number;
      name: string;
      email: string;
      password_hash: string;
      role: string;
    }>('SELECT id, name, email, password_hash, role FROM users WHERE LOWER(email) = LOWER(?)', [
      email.trim(),
    ]);

    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({
      id: Number(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
    });

    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecureRequest(req),
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      user: {
        id: Number(user.id),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  })
);

router.post('/logout', (req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(req),
  });
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.json({ user: null });
    return;
  }
  res.json({
    user: {
      id: session.id,
      name: session.name,
      email: session.email,
      role: session.role,
    },
  });
});

router.post(
  '/change-password',
  requireAdmin,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Current password and new password (min 6 chars) are required.' });
      return;
    }

    const user = await db.get<{ id: number; password_hash: string }>(
      'SELECT id, password_hash FROM users WHERE id = ?',
      [req.user!.id]
    );

    if (!user || !verifyPassword(currentPassword, user.password_hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [
      hashPassword(newPassword),
      Number(user.id),
    ]);
    res.json({ ok: true, message: 'Password updated successfully.' });
  })
);

export default router;
