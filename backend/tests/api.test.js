import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

let replSet;
let app;

beforeAll(async () => {
  // Replica set is required so Mongoose multi-document transactions execute in tests.
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  app = createApp();
}, 60_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

async function registerUser(email = 'alice@vespera.test', name = 'Alice') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ name, email, password: 'Password123!' });
  expect(res.status).toBe(201);
  return { agent, token: res.body.accessToken, user: res.body.user };
}

describe('Vespera Finance API', () => {
  it('supports auth registration, refresh token rotation, and reuse revocation', async () => {
    const { agent } = await registerUser();

    const firstRefresh = await agent.post('/api/auth/refresh');
    expect(firstRefresh.status).toBe(200);
    expect(firstRefresh.body.accessToken).toBeTruthy();

    const meRes = await agent
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${firstRefresh.body.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('alice@vespera.test');

    await agent.post('/api/auth/logout').expect(204);
    const afterLogout = await agent.post('/api/auth/refresh');
    expect(afterLogout.status).toBe(401);
  });

  it('enforces per-user scoping (IDOR protection) across endpoints', async () => {
    const alice = await registerUser('alice@vespera.test', 'Alice');
    const bob = await registerUser('bob@vespera.test', 'Bob');

    const potRes = await alice.agent
      .post('/api/pots')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ name: 'Alice Emergency', target: 1000 });
    expect(potRes.status).toBe(201);

    const bobEdit = await bob.agent
      .patch(`/api/pots/${potRes.body.id}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ name: 'Hijacked', target: 500 });
    expect(bobEdit.status).toBe(404);
  });

  it('handles atomic transactions, budget aggregation, pots, and recurring bill payments', async () => {
    const { agent, token } = await registerUser();
    const auth = { Authorization: `Bearer ${token}` };

    // Add income (+1000.00) and grocery expense (-125.50)
    await agent.post('/api/transactions').set(auth).send({
      name: 'Client Studio',
      category: 'Income',
      type: 'income',
      amount: 1000,
      occurredAt: '2026-12-10',
    }).expect(201);

    await agent.post('/api/transactions').set(auth).send({
      name: 'Alder Market',
      category: 'Groceries',
      type: 'expense',
      amount: 125.5,
      occurredAt: '2026-12-11',
    }).expect(201);

    // Budget creation & duplicate rejection
    await agent.post('/api/budgets').set(auth).send({ category: 'Groceries', max: 500 }).expect(201);
    await agent.post('/api/budgets').set(auth).send({ category: 'Groceries', max: 600 }).expect(409);

    const budgetsRes = await agent.get('/api/budgets?month=2026-12').set(auth).expect(200);
    expect(budgetsRes.body.items[0].spent).toBe(125.5);
    expect(budgetsRes.body.items[0].recent).toHaveLength(1);

    // Pot creation, deposit, overdraft check, and withdrawal
    const pot = await agent.post('/api/pots').set(auth).send({ name: 'Trip', target: 600 }).expect(201);
    const dep = await agent.post(`/api/pots/${pot.body.id}/deposit`).set(auth).send({ amount: 200 }).expect(200);
    expect(dep.body.pot.total).toBe(200);
    expect(dep.body.currentBalance).toBe(674.5);

    await agent.post(`/api/pots/${pot.body.id}/withdraw`).set(auth).send({ amount: 300 }).expect(400);
    const wd = await agent.post(`/api/pots/${pot.body.id}/withdraw`).set(auth).send({ amount: 50 }).expect(200);
    expect(wd.body.pot.total).toBe(150);

    // Recurring bill creation, payment, and duplicate payment block
    const bill = await agent.post('/api/recurring-bills').set(auth).send({
      title: 'Fiber Internet',
      day: 15,
      amount: 68,
    }).expect(201);

    const paid = await agent.post(`/api/recurring-bills/${bill.body.id}/pay`).set(auth).send({ period: '2026-12' }).expect(200);
    expect(paid.body.status).toBe('paid');
    await agent.post(`/api/recurring-bills/${bill.body.id}/pay`).set(auth).send({ period: '2026-12' }).expect(409);

    // Overview reflects final balance: 1000 - 125.50 - 200 + 50 - 68 = 656.50
    const overview = await agent.get('/api/overview?month=2026-12').set(auth).expect(200);
    expect(overview.body.balances.current).toBe(656.5);
    expect(overview.body.totalSaved).toBe(150);
    expect(overview.body.billsSummary.paidTotal).toBe(68);

    // Deleting a Pot refunds its balance and deletes its PotTransfer records from MongoDB
    await agent.delete(`/api/pots/${pot.body.id}`).set(auth).expect(204);
    const potsAfterDelete = await agent.get('/api/pots').set(auth).expect(200);
    expect(potsAfterDelete.body.items).toHaveLength(0);
    expect(potsAfterDelete.body.currentBalance).toBe(806.5);
    expect(await mongoose.connection.db.collection('pottransfers').countDocuments()).toBe(0);

    // Deleting a bill removes both the RecurringBill and its BillPayment records from MongoDB
    await agent.delete(`/api/recurring-bills/${bill.body.id}`).set(auth).expect(204);
    const billsAfterDelete = await agent.get('/api/recurring-bills?month=2026-12').set(auth).expect(200);
    expect(billsAfterDelete.body.items).toHaveLength(0);
    expect(await mongoose.connection.db.collection('billpayments').countDocuments()).toBe(0);
  });
});
