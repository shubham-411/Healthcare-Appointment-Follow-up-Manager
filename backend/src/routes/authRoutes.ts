import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/User';
import { DoctorProfile } from '../models/DoctorProfile';
import { hashPassword, verifyPassword, signToken, SESSION_COOKIE_NAME } from '../utils/jwt';
import { attachUser } from '../middleware/auth';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['patient', 'doctor']),
  specialisation: z.string().optional(),
  slotDurationMin: z.number().optional(),
  workingHoursStart: z.string().optional(),
  workingHoursEnd: z.string().optional()
});

function cookieOpts() {
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7
  };
}

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const data = parsed.data;

  const existing = await User.findOne({ email: data.email });
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const passwordHash = await hashPassword(data.password);
  const user = await User.create({ email: data.email, passwordHash, name: data.name, role: data.role });

  if (data.role === 'doctor') {
    await DoctorProfile.create({
      userId: user._id,
      specialisation: data.specialisation || 'General Physician',
      slotDurationMin: data.slotDurationMin || 30,
      workingHoursStart: data.workingHoursStart || '09:00',
      workingHoursEnd: data.workingHoursEnd || '17:00',
      leaveDays: []
    });
  }

  const token = signToken({ id: user._id.toString(), email: user.email, role: user.role, name: user.name });
  res.cookie(SESSION_COOKIE_NAME, token, cookieOpts());
  res.json({ id: user._id, email: user.email, role: user.role, name: user.name });
});

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request' });

  const user = await User.findOne({ email: parsed.data.email });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const token = signToken({ id: user._id.toString(), email: user.email, role: user.role, name: user.name });
  res.cookie(SESSION_COOKIE_NAME, token, cookieOpts());
  res.json({ id: user._id, email: user.email, role: user.role, name: user.name });
});

router.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

router.get('/me', attachUser, (req, res) => {
  res.json({ user: req.user || null });
});

export default router;
