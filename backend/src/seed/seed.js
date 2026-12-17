import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDb, withTransaction } from '../config/db.js';
import { BillPayment } from '../models/BillPayment.js';
import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { Pot } from '../models/Pot.js';
import { RecurringBill } from '../models/RecurringBill.js';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import { DEFAULT_CATEGORIES, toCents } from '../utils/finance.js';

const DEMO_TRANSACTIONS = [
  { name: 'Clara Vance Studio', category: 'Income', date: '2026-12-14', amount: 1250.0 },
  { name: 'Alder & Pine Groceries', category: 'Groceries', date: '2026-12-13', amount: -84.2 },
  { name: 'Kestrel Roasters', category: 'Dining Out', date: '2026-12-12', amount: -28.5 },
  { name: 'Northstar Fiber', category: 'Bills', date: '2026-12-10', amount: -68.0 },
  { name: 'Meridian Cinema', category: 'Entertainment', date: '2026-12-09', amount: -34.0 },
  { name: 'Cedar Botanicals', category: 'Personal Care', date: '2026-12-08', amount: -46.0 },
  { name: 'Harbor Market', category: 'Groceries', date: '2026-12-07', amount: -112.4 },
  { name: 'Oakwood Municipal Water', category: 'Bills', date: '2026-12-05', amount: -54.0 },
  { name: 'Atelier Advisory Retainer', category: 'Income', date: '2026-12-04', amount: 2564.25 },
  { name: 'Bistro Lento', category: 'Dining Out', date: '2026-12-03', amount: -74.0 },
  { name: 'Loom & Paper', category: 'Entertainment', date: '2026-12-02', amount: -31.0 },
  { name: 'City Grid Electric', category: 'Bills', date: '2026-12-01', amount: -118.0 },
  { name: 'Harbor Loft HOA', category: 'Bills', date: '2026-12-12', amount: -302.0 },
  { name: 'Greenleaf Co-op', category: 'Groceries', date: '2026-11-29', amount: -76.8 },
  { name: 'Sora Apothecary', category: 'Personal Care', date: '2026-11-27', amount: -42.0 },
  { name: 'Trattoria Verde', category: 'Dining Out', date: '2026-11-25', amount: -40.0 },
  { name: 'Civic Transit Pass', category: 'Bills', date: '2026-11-22', amount: -92.0 },
  { name: 'Alder & Pine Groceries', category: 'Groceries', date: '2026-11-20', amount: -51.6 },
  { name: 'Symphony Hall', category: 'Entertainment', date: '2026-11-18', amount: -64.0 },
  { name: 'Cloudvault Storage', category: 'Bills', date: '2026-11-15', amount: -14.0 },
  { name: 'Kestrel Roasters', category: 'Dining Out', date: '2026-11-12', amount: -19.5 },
  { name: 'Harbor Market', category: 'Groceries', date: '2026-11-09', amount: -95.1 },
  { name: 'Clara Vance Studio', category: 'Income', date: '2026-11-05', amount: 1250.0 },
];

const DEMO_BUDGETS = [
  { category: 'Bills', max: 750 },
  { category: 'Groceries', max: 500 },
  { category: 'Dining Out', max: 200 },
  { category: 'Personal Care', max: 150 },
];

const DEMO_POTS = [
  { name: 'Emergency reserve', total: 3600, target: 5000, accent: 'bg-secondary', border: 'border-secondary' },
  { name: 'Kyoto sabbatical', total: 1450, target: 3000, accent: 'bg-tertiary', border: 'border-tertiary' },
  { name: 'New laptop', total: 980, target: 1800, accent: 'bg-primary', border: 'border-primary' },
  { name: 'Home studio', total: 820, target: 1500, accent: 'bg-warning', border: 'border-warning' },
  { name: 'Garden & patio', total: 340, target: 800, accent: 'bg-secondary', border: 'border-secondary' },
];

const DEMO_BILLS = [
  { title: 'City Grid Electric', day: 1, amount: 118.0, paid: true },
  { title: 'Oakwood Municipal Water', day: 5, amount: 54.0, paid: true },
  { title: 'Northstar Fiber', day: 10, amount: 68.0, paid: true },
  { title: 'Harbor Loft HOA', day: 12, amount: 302.0, paid: true },
  { title: 'Civic Transit Pass', day: 18, amount: 92.0, paid: false },
  { title: 'Cloudvault Storage', day: 19, amount: 22.5, paid: false },
  { title: 'Vanguard Term Life', day: 24, amount: 49.5, paid: false },
  { title: 'Atelier Press Digital', day: 28, amount: 44.0, paid: false },
];

async function seed() {
  await connectDb();
  const email = (process.env.SEED_EMAIL || 'demo@vespera.local').toLowerCase();
  const password = process.env.SEED_PASSWORD || crypto.randomBytes(12).toString('base64url');
  const existing = await User.findOne({ email });
  if (existing) {
    console.log('Demo user already seeded:', email);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await withTransaction(async (session) => {
    const [user] = await User.create(
      [{ email, passwordHash, name: 'Clara Vance', currentBalanceCents: toCents(4836) }],
      { session },
    );
    const categories = await Category.insertMany(
      DEFAULT_CATEGORIES.map((c) => ({ ...c, userId: user._id })),
      { session },
    );
    const catMap = new Map(categories.map((c) => [c.name, c]));

    const txDocs = await Transaction.insertMany(
      DEMO_TRANSACTIONS.map((t) => ({
        userId: user._id,
        categoryId: catMap.get(t.category)._id,
        categoryName: t.category,
        name: t.name,
        amountCents: toCents(t.amount),
        occurredAt: new Date(`${t.date}T12:00:00Z`),
      })),
      { session },
    );

    await Budget.insertMany(
      DEMO_BUDGETS.map((b) => {
        const cat = catMap.get(b.category);
        return {
          userId: user._id,
          categoryId: cat._id,
          category: cat.name,
          maxCents: toCents(b.max),
          accent: cat.accent,
          border: cat.border,
          stroke: cat.stroke,
        };
      }),
      { session },
    );

    await Pot.insertMany(
      DEMO_POTS.map((p) => ({
        userId: user._id,
        name: p.name,
        totalCents: toCents(p.total),
        targetCents: toCents(p.target),
        accent: p.accent,
        border: p.border,
      })),
      { session },
    );

    const billDocs = await RecurringBill.insertMany(
      DEMO_BILLS.map((b) => ({
        userId: user._id,
        title: b.title,
        categoryId: catMap.get('Bills')._id,
        day: b.day,
        amountCents: toCents(b.amount),
      })),
      { session },
    );

    const paidPayments = [];
    DEMO_BILLS.forEach((b, idx) => {
      if (!b.paid) return;
      const matchingTx = txDocs.find((t) => t.name === b.title && t.occurredAt.toISOString().startsWith('2026-12'));
      if (matchingTx) {
        paidPayments.push({
          userId: user._id,
          recurringBillId: billDocs[idx]._id,
          period: '2026-12',
          transactionId: matchingTx._id,
        });
      }
    });
    if (paidPayments.length > 0) await BillPayment.insertMany(paidPayments, { session });
  });

  console.log(`Seeded user: ${email} (password: ${process.env.SEED_PASSWORD ? '[from SEED_PASSWORD]' : password})`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
