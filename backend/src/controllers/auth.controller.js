import { env } from '../config/env.js';
import * as authService from '../services/auth.service.js';
import { asyncHandler } from '../utils/finance.js';

const REFRESH_COOKIE = 'vespera_refresh';

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, rawRefreshToken } = await authService.register(req.body);
  setRefreshCookie(res, rawRefreshToken);
  res.status(201).json({ user, accessToken });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, rawRefreshToken } = await authService.login(req.body);
  setRefreshCookie(res, rawRefreshToken);
  res.json({ user, accessToken });
});

export const refresh = asyncHandler(async (req, res) => {
  const { user, accessToken, rawRefreshToken } = await authService.refresh(req.cookies?.[REFRESH_COOKIE]);
  setRefreshCookie(res, rawRefreshToken);
  res.json({ user, accessToken });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies?.[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  res.status(204).end();
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  res.json({ user });
});
