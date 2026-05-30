# 🛰️ ROVTrack

> **ROV Pilot Financial Tracker** — a single-user financial management system for an offshore ROV (Remotely Operated Vehicle) pilot, built on top of a living, generative 3D deep-ocean environment.

The entire application runs inside a persistent Three.js underwater scene. UI panels float as glassmorphism overlays above an animated ROV that patrols the seafloor, while you track trips, income, and expenses.

---

## ✨ Features

- **Generative 3D ocean** — animated ROV (built entirely from Three.js primitives), marine snow, caustics, god rays, bioluminescence, coral, and fish schools. No external 3D assets.
- **Trip / contract management** — daily-rate income with allowances, ongoing trips, and overlapping-trip support.
- **Monthly income engine** — splits trip working days by calendar month and models offshore payroll (salary paid on the 1st for the *previous* month).
- **Expense & transaction tracking** — categorized expenses, withdrawals, adjustments, and auto-created salary credits.
- **Dashboard** — KPI cards, income-vs-expense bar chart, balance-trend line chart, and expense-breakdown donut.
- **Exports** — PDF (jsPDF) and Excel (SheetJS).
- **Auth** — single-user JWT auth stored in httpOnly cookies.
- **Responsive** — desktop sidebar + mobile bottom navigation.

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS v3 |
| 3D | Three.js, @react-three/fiber, @react-three/drei, @react-three/postprocessing |
| Animation | Framer Motion |
| Charts | Recharts |
| State | Zustand |
| Dates | date-fns |
| Backend | Node.js + Express |
| Database | SQLite (better-sqlite3) |
| Auth | jsonwebtoken + bcryptjs (httpOnly cookies) |
| Export | jsPDF + jspdf-autotable, xlsx (SheetJS) |

---

## ✅ Prerequisites

- **Node.js ≥ 18** (developed on Node 26)
- **npm ≥ 9**

No Docker, no cloud services, no external 3D assets required.

---

## 🚀 Install & Run

```bash
# 1. Install dependencies for root, backend, and frontend
npm run install:all

# 2. Seed the database (creates backend/rovtrack.db with demo data)
npm run seed

# 3. Run backend + frontend together
npm run dev
```

- Backend API: `http://localhost:4000`
- Frontend: `http://localhost:5173`

> The Vite dev server proxies `/api` to the backend, so cookies work without CORS headaches.

### First launch

If no user exists, the app redirects to a **one-time Setup screen** (username, password, initial balance). After that, use the standard **Login** page.

> The seed script creates a demo user — **username: `pilot`**, **password: `password123`** — and demo trips/transactions. Skip the seed if you want to go through setup yourself.

---

## 🔑 Environment Variables

Create `backend/.env` (optional — sensible defaults are used):

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | Backend port |
| `JWT_SECRET` | `dev-insecure-secret-change-me` | JWT signing secret — **set a strong value in production** |
| `NODE_ENV` | `development` | Set to `production` to enable `secure` cookies |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin |

---

## 🧮 How Payroll Logic Works

ROVTrack models the way offshore pilots are actually paid.

1. **Daily-rate income.** Each trip earns `daily_rate × working_days`, where working days are inclusive of both the start and end date. Ongoing trips count days up to *today* and recompute on every load.

2. **Allowances.** A trip's flat allowance is attributed entirely to the **month the trip starts** (or the first tracked month, if it starts earlier).

3. **Overlapping trips.** If two trips overlap on a given day, that day earns the **sum** of both daily rates.

4. **Monthly split.** Every trip's working days are split across calendar months. For each `(year, month)` we store total working days, income from trips, allowances, and the combined `total_income` in the `monthly_income` table (cents). Past months are cached and only recomputed when a trip is added/edited/deleted.

5. **Payday = 1st of the next month.** The salary you receive on the **1st of month N** represents income earned in **month N-1**. So:
   - *Current Month Income* — earned this month, not yet payable.
   - *Previous Month Income* — earned last month, payable (credited) on the 1st of this month.
   - A month's income is considered **received** only once its payday has passed (i.e. months strictly before the current month).

6. **Balance.**
   ```
   current_balance = initial_balance + total_income_received − total_expenses
   net_profit      = total_accumulated_income − total_expenses
   ```
   `total_income_received` = sum of monthly income for months already paid. Any trip or transaction change triggers a **full recalculation** of monthly income and balance.

7. **Crediting salary.** On the 1st of a month, the dashboard shows a *Credit Salary* banner. Clicking it marks the previous month credited and creates an `income_credit` transaction.

> All money is stored as **integer cents** and converted to display dollars only at the API boundary.

---

## 📁 Project Structure

```
rovtrack/
├── README.md
├── package.json              # root — concurrently runs both servers
├── backend/                  # Express + SQLite API
│   ├── server.js
│   ├── db/                   # connection, schema, seed
│   ├── middleware/auth.js
│   ├── routes/               # auth, trips, transactions, monthly, dashboard, settings, reports
│   └── utils/                # incomeCalculator, balanceRecalculator, logger
└── frontend/                 # React + Vite + Three.js
    └── src/
        ├── three/            # OceanScene + all generative scene components
        ├── components/       # layout, ui, charts
        └── pages/            # Loading, Login, Setup, Dashboard, Trips, Transactions, Reports, Settings
```

---

## 📜 Scripts

| Command | Description |
|---|---|
| `npm run install:all` | Install root + backend + frontend deps |
| `npm run seed` | Create & seed the SQLite database |
| `npm run dev` | Run backend + frontend together |
| `npm run dev:backend` | Backend only |
| `npm run dev:frontend` | Frontend only |
| `npm run build` | Production build of the frontend |

---

## 🔒 Notes

- The SQLite `.db` file is git-ignored — regenerate it with `npm run seed`.
- Passwords are bcrypt-hashed (12 rounds). JWTs live in httpOnly cookies (7-day expiry).
- Single-user by design. Multi-user, cloud sync, 2FA, and currency conversion are out of scope for v1.
