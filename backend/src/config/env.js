import crypto from 'node:crypto';
import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

function required(name, devFallback) {
  const val = process.env[name];
  if (val) return val;
  if (!isProd && devFallback) return devFallback();
  throw new Error(`Missing required environment variable: ${name}`);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT) || 4000,
  mongoUri: required('MONGO_URI', () => 'mongodb://127.0.0.1:27017/vespera?replicaSet=rs0'),
  jwtAccessSecret: required('JWT_ACCESS_SECRET', () => crypto.randomBytes(32).toString('hex')),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET', () => crypto.randomBytes(32).toString('hex')),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
