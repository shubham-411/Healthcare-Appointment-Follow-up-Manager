import { Router } from 'express';
import { attachUser, requireAuth, requireRole } from '../middleware/auth';
import { getGoogleAuthUrl, exchangeCodeForTokens } from '../utils/googleCalendar';
import { User } from '../models/User';
import { verifyToken, SESSION_COOKIE_NAME } from '../utils/jwt';

const router = Router();

router.get('/oauth', attachUser, requireAuth, requireRole('doctor'), (_req, res) => {
  res.redirect(getGoogleAuthUrl());
});

router.get('/callback', async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  const user = token ? verifyToken(token) : null;
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

  if (!user) return res.redirect(`${clientUrl}/login`);

  const code = req.query.code as string;
  if (!code) return res.redirect(`${clientUrl}/doctor/dashboard?calendar=error`);

  try {
    const tokens = await exchangeCodeForTokens(code);
    await User.findByIdAndUpdate(user.id, {
      googleAccessToken: tokens.access_token || undefined,
      googleRefreshToken: tokens.refresh_token || undefined,
      googleTokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined
    });
    res.redirect(`${clientUrl}/doctor/dashboard?calendar=connected`);
  } catch (err) {
    console.error('[google/callback] token exchange failed:', err);
    res.redirect(`${clientUrl}/doctor/dashboard?calendar=error`);
  }
});

export default router;
