import { Category } from '../models/Category.js';
import { THEME_PRESETS } from '../utils/finance.js';

export async function ensureCategory(userId, name, session = null) {
  const existing = await Category.findOne({ userId, name }).session(session);
  if (existing) return existing;

  const count = await Category.countDocuments({ userId }).session(session);
  const preset = THEME_PRESETS[count % THEME_PRESETS.length];
  const [created] = await Category.create([{ userId, name, ...preset }], { session });
  return created;
}
