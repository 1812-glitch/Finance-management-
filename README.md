# Vespera Finance — Full-Stack Personal Finance App

A full-stack personal finance workspace built with **Vite + React.js + React Router + Tailwind CSS** on the frontend and **Node.js + Express.js + MongoDB (Mongoose)** on the backend.

## Prerequisites

- **Node.js** 20+ and **npm** 10+
- **MongoDB** (MongoDB Atlas cluster or local MongoDB running as a **Replica Set**, which is required for multi-document ACID transactions on pot transfers, transaction balance updates, and recurring bill payments)

### Local MongoDB Replica Set (Optional)
If running MongoDB locally instead of Atlas:
```bash
mongod --replSet rs0 --dbpath /path/to/data
```
Then once in `mongosh`:
```js
rs.initiate()
```

## Environment Setup

1. Create `backend/.env`:
   ```env
   NODE_ENV=development
   PORT=4000
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/vespera?retryWrites=true&w=majority
   JWT_ACCESS_SECRET=replace-with-strong-random-secret
   JWT_REFRESH_SECRET=replace-with-strong-random-secret
   CORS_ORIGIN=http://localhost:5173
   ```
2. Create `frontend/.env`:
   ```env
   VITE_API_URL=/api
   ```
3. Install workspace dependencies from the repository root:
   ```bash
   npm install
   ```
4. Seed sample data (optional — set `SEED_EMAIL` and `SEED_PASSWORD` in `backend/.env` or let the script generate a one-time password):
   ```bash
   npm run seed
   ```

## Running Locally

Start backend (`http://localhost:4000`) and frontend (`http://localhost:5173`) in separate terminals:
```bash
npm run dev:backend
npm run dev:frontend
```

## Running Tests & Production Build

```bash
npm test      # Runs backend API integration tests (MongoMemoryReplSet) + frontend Vitest suite
npm run build # Builds the production Vite bundle in frontend/dist
```

## API Overview

- `GET /health` — Health check reporting MongoDB connection readiness.
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me` — Password hashing (`bcryptjs`), short-lived JWT access tokens (`15m`), and rotated `HttpOnly` refresh cookies.
- `GET /api/overview?month=YYYY-MM` — Aggregated balances, pots, 5 latest transactions, monthly budgets, and bill summary.
- `GET/POST/PATCH/DELETE /api/transactions` — Server-side search, sort, category filtering, 10-per-page pagination, and atomic balance updates.
- `GET/POST/PATCH/DELETE /api/budgets` — Monthly category caps with live spending aggregation and top 3 charges.
- `GET/POST/PATCH/DELETE /api/pots`, `POST /api/pots/:id/deposit`, `POST /api/pots/:id/withdraw` — Savings pots with atomic balance transfers and overdraft checks.
- `GET/POST/PATCH/DELETE /api/recurring-bills`, `POST /api/recurring-bills/:id/pay` — Dynamic `paid` / `due-soon` / `upcoming` statuses and idempotent monthly payments.
