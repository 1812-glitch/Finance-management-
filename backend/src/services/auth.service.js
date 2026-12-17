import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { Category } from '../models/Category.js';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import { ApiError, DEFAULT_CATEGORIES, toDollars } from '../utils/finance.js';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (raw) => crypto.createHash('sha256').update(raw).digest('hex');

function signAccessToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtAccessSecret, { expiresIn: '15m' });
}

function serializeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    currency: user.currency,
    currentBalance: toDollars(user.currentBalanceCents),
  };
}

async function createSessionTokens(userId, session = null) {
  const rawRefreshToken = crypto.randomBytes(48).toString('hex');
  await Session.create(
    [{
      userId,
      tokenHash: hashToken(rawRefreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    }],
    session ? { session } : undefined,
  );
  return { accessToken: signAccessToken(userId), rawRefreshToken };
}

export async function register({ name, email, password }) {
  const normalizedEmail = email.toLowerCase();
  const exists = await User.exists({ email: normalizedEmail });
  if (exists) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists.', {
      email: 'Email is already registered.',
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await withTransaction(async (session) => {
    const [user] = await User.create(
      [{ name, email: normalizedEmail, passwordHash, currentBalanceCents: 0 }],
      { session },
    );
    await Category.insertMany(
      DEFAULT_CATEGORIES.map((c) => ({ ...c, userId: user._id })),
      { session },
    );
    const tokens = await createSessionTokens(user._id, session);
    return { user: serializeUser(user), ...tokens };
  });

  return result;
}

export async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }
  const tokens = await createSessionTokens(user._id);
  return { user: serializeUser(user), ...tokens };
}

export async function refresh(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'NO_REFRESH_TOKEN', 'Refresh token missing.');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const existing = await Session.findOne({ tokenHash });
  if (!existing || existing.expiresAt <= new Date()) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please sign in again.');
  }

  // Revoke all sessions if an already-rotated refresh token is replayed.
  if (existing.revokedAt) {
    await Session.updateMany({ userId: existing.userId, revokedAt: null }, { revokedAt: new Date() });
    throw new ApiError(401, 'TOKEN_REUSE', 'Session invalidated. Please sign in again.');
  }

  const user = await User.findById(existing.userId);
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'User no longer exists.');

  return withTransaction(async (session) => {
    await Session.updateOne({ _id: existing._id }, { revokedAt: new Date() }, { session });
    const tokens = await createSessionTokens(user._id, session);
    return { user: serializeUser(user), ...tokens };
  });
}

export async function logout(rawRefreshToken) {
  if (!rawRefreshToken) return;
  await Session.updateOne({ tokenHash: hashToken(rawRefreshToken) }, { revokedAt: new Date() });
}

export async function getMe(userId) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
  return serializeUser(user);
}
