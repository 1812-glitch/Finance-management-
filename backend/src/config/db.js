import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDb(uri = env.mongoUri) {
  // Node's c-ares resolver on Windows can return querySrv ECONNREFUSED for mongodb+srv:// unless public DNS servers are set.
  if (uri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
  await mongoose.connect(uri);
}

// Runs multi-document writes atomically inside a MongoDB replica-set session.
export async function withTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
