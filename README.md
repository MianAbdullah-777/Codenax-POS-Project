# Codenax POS

A full-featured Point of Sale system built with Next.js 16, React 19, and PostgreSQL.

## Features

- **POS Terminal** — Product browsing, cart management, checkout with cash/card payments, receipt generation
- **Product & Category Management** — Full CRUD with search, filter, pagination, stock tracking
- **Order Management** — Order history, detail view, cancellation with stock restoration
- **Kitchen Display** — Kanban board with status transitions (new → preparing → ready → completed)
- **Table Management** — Create/edit tables, reservations, dine-in order assignment
- **Inventory Management** — Stock adjustments, movement history, low-stock alerts
- **Staff Management** — Role-based access (admin, manager, cashier, waiter, chef, host, security)
- **Customer Management** — Customer database with order history tracking
- **Shift Management** — Cash reconciliation, sales breakdown per shift
- **Reports & Analytics** — Revenue, daily trends, top products, payment breakdown, staff performance
- **Settings** — Store info, tax/discount rates, payment methods, receipt customization
- **Authentication** — Supabase Auth integration with JWT tokens and role-based permissions

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16.4.6 (App Router) |
| Frontend | React 19, TypeScript, Tailwind CSS 4 |
| Database | PostgreSQL 18 |
| DB Driver | node-postgres (`pg`) |
| Auth | Supabase Auth (optional — works without it in dev) |
| Password Hashing | bcryptjs |
| Build | Turbopack (dev), Webpack (production) |

## Quick Start

### Prerequisites

- Node.js 18+ 
- PostgreSQL 14+ running locally
- npm or yarn

### Installation

```bash
git clone <repo-url>
cd codenax-pos
npm install
```

### Database Setup

1. Create the PostgreSQL database:

```sql
CREATE DATABASE codenax_pos;
```

2. Configure the connection in `.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/codenax_pos"
```

3. The database schema (15 tables) and seed data are applied automatically on first startup via the auto-migration system.

Alternatively, run migrations manually:

```bash
npm run db:setup
```

### Environment Variables

Create `.env` (or `.env.local`) in the project root:

```env
# Required — PostgreSQL connection
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"

# Optional — Supabase Auth (skip for local development)
NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

**Without Supabase:** The app runs in "bypass" mode — all API routes are accessible, authentication is skipped, and a default admin user is active. This is the default for local development.

**With Supabase:** Full authentication is enforced. API routes require a valid Bearer token. Staff accounts are linked to Supabase Auth users.

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build     # Uses Webpack bundler
npm start         # Starts production server
```

> **Note:** The Turbopack build may fail on Windows due to junction point permissions. Use `next build --webpack` as a workaround.

## Project Structure

```
src/
├── app/
│   ├── (admin)/          # All admin pages (13 pages)
│   │   ├── page.tsx      # Dashboard
│   │   ├── pos/          # POS terminal
│   │   ├── products/     # Product management
│   │   ├── categories/   # Category management
│   │   ├── sales/        # Sales history
│   │   ├── kitchen/      # Kitchen display
│   │   ├── tables/       # Table management
│   │   ├── inventory/    # Inventory management
│   │   ├── staff/        # Staff management
│   │   ├── customers/    # Customer management
│   │   ├── shifts/       # Shift management
│   │   ├── reports/      # Reports & analytics
│   │   ├── settings/     # Store settings
│   │   └── layout.tsx    # Permission-gated layout
│   ├── api/              # 27 API route files
│   │   ├── auth/         # login, signup, me, logout
│   │   ├── products/     # CRUD + [id]
│   │   ├── categories/   # CRUD + [id]
│   │   ├── orders/       # CRUD + [id] (cancel)
│   │   ├── tables/       # CRUD + [id] (status)
│   │   ├── kitchen/      # CRUD + [id] (status)
│   │   ├── staff/        # CRUD + [id]
│   │   ├── customers/    # CRUD + [id]
│   │   ├── shifts/       # list, start + [id] (end)
│   │   ├── inventory/    # list + [id] (adjust) + history
│   │   ├── settings/     # GET + PUT
│   │   ├── reports/      # GET with date params
│   │   ├── roles/        # GET
│   │   └── health/       # GET
│   └── login/            # Login page
├── components/           # Reusable UI components
├── context/
│   ├── StoreContext.tsx   # Global state + all CRUD operations
│   └── AuthContext.tsx    # Authentication state
├── lib/
│   ├── db.ts             # PostgreSQL connection + migrations
│   ├── api.ts            # Frontend API client
│   ├── api-helpers.ts    # Response helpers + sanitizers
│   ├── auth.ts           # Server-side auth + permissions
│   └── supabase/         # Supabase client/server helpers
├── data/products.ts      # Seed product data + billing calculator
└── types/index.ts        # TypeScript type definitions

migrations/               # 8 SQL migration files (001-008)
```

## Database Schema

15 tables in PostgreSQL:

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `categories` | Product categories | name (unique), icon, status |
| `products` | Product catalog | name, price, stock (≥0), sku (unique), category, min_stock |
| `staff` | Staff accounts | name, email (unique), role, password_hash, auth_id |
| `roles` | Role definitions | name, permissions (JSONB) |
| `customers` | Customer records | name, email, phone, total_spent, total_orders |
| `orders` | Completed orders | invoice_number (unique), subtotal, discount, tax, total, payment_method, status |
| `order_items` | Line items per order | order_id (FK), product_id, name, price, quantity, line_total |
| `payments` | Payment records | order_id (FK), method, amount, status (completed/refunded) |
| `stock_transactions` | Stock movement log | product_id (FK), type (sale/restock/adjustment/return), quantity, previous_stock, new_stock |
| `restaurant_tables` | Dine-in tables | number (unique), seats, status, order_id |
| `kitchen_orders` | Kitchen display orders | order_number (unique), table_id (FK), status (new/preparing/ready/completed) |
| `kitchen_order_items` | Kitchen order items | kitchen_order_id (FK), product_id, name, quantity, price |
| `shifts` | Staff shifts | staff_id (FK), opening_cash, closing_cash, total_sales, status |
| `settings` | Store configuration | store_name, currency, tax_rate, discount_rate (singleton, id=1) |
| `_migrations` | Migration tracking | name (unique), applied_at |

### Key Relationships

- `orders` → `order_items` (1:N, cascade delete)
- `orders` → `payments` (1:N, cascade delete)
- `products` → `stock_transactions` (1:N, cascade delete)
- `kitchen_orders` → `kitchen_order_items` (1:N, cascade delete)
- `kitchen_orders` → `restaurant_tables` (N:1, restrict delete)
- `shifts` → `staff` (N:1, restrict delete)

## API Reference

All endpoints return JSON. Error responses: `{ "error": "message" }`.

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/login` | Sign in with email/password | No |
| POST | `/api/auth/signup` | Create staff account | manageStaff |
| GET | `/api/auth/me` | Get current user | Bearer token |
| POST | `/api/auth/logout` | Sign out | Bearer token |

### Products

| Method | Endpoint | Description | Permission |
|--------|----------|-------------|------------|
| GET | `/api/products` | List all products | products |
| POST | `/api/products` | Create product | manageProducts |
| GET | `/api/products/[id]` | Get product | products |
| PUT | `/api/products/[id]` | Update product | manageProducts |
| DELETE | `/api/products/[id]` | Delete product | manageProducts |

### Categories

| Method | Endpoint | Description | Permission |
|--------|----------|-------------|------------|
| GET | `/api/categories` | List categories | categories |
| POST | `/api/categories` | Create category | manageCategories |
| GET | `/api/categories/[id]` | Get category | categories |
| PUT | `/api/categories/[id]` | Update category | manageCategories |
| DELETE | `/api/categories/[id]` | Delete (no products) | manageCategories |

### Orders

| Method | Endpoint | Description | Permission |
|--------|----------|-------------|------------|
| GET | `/api/orders` | List orders with items/payments | sales |
| POST | `/api/orders` | Create order (atomic transaction) | pos |
| GET | `/api/orders/[id]` | Get order detail | sales |
| PATCH | `/api/orders/[id]` | Cancel order (`action: "cancel"`) | sales |

**Order creation** runs in a PostgreSQL transaction:
1. Locks products with `SELECT ... FOR UPDATE`
2. Validates stock availability
3. Recalculates totals using DB prices and settings (server-side)
4. Deducts stock atomically
5. Creates order, order_items, payment, and stock_transaction records

**Order cancellation** restores stock and marks payment as refunded.

### Tables

| Method | Endpoint | Description | Permission |
|--------|----------|-------------|------------|
| GET | `/api/tables` | List tables | tables |
| POST | `/api/tables` | Create table | manageTables |
| GET | `/api/tables/[id]` | Get table with order | tables |
| PUT | `/api/tables/[id]` | Edit number/seats | manageTables |
| PATCH | `/api/tables/[id]` | Update status/order | tables |
| DELETE | `/api/tables/[id]` | Delete (available only) | manageTables |

### Kitchen

| Method | Endpoint | Description | Permission |
|--------|----------|-------------|------------|
| GET | `/api/kitchen` | List kitchen orders | kitchen |
| POST | `/api/kitchen` | Create kitchen order | kitchen |
| PATCH | `/api/kitchen/[id]` | Update status | kitchen |

Status transitions enforced server-side: `new → preparing → ready → completed` (no skipping, no backward).

### Inventory

| Method | Endpoint | Description | Permission |
|--------|----------|-------------|------------|
| GET | `/api/inventory` | Products with stock info | inventory |
| PATCH | `/api/inventory/[id]` | Adjust stock | inventory |
| GET | `/api/inventory/[id]/history` | Stock movement history | inventory |

### Other Endpoints

| Method | Endpoint | Description | Permission |
|--------|----------|-------------|------------|
| GET/POST | `/api/staff` | List/create staff | staff/manageStaff |
| GET/PUT/DELETE | `/api/staff/[id]` | Staff CRUD | staff/manageStaff |
| GET/POST | `/api/customers` | List/create customers | customers |
| GET/PUT/DELETE | `/api/customers/[id]` | Customer CRUD | customers |
| GET/POST | `/api/shifts` | List/start shift | shifts |
| GET/PATCH | `/api/shifts/[id]` | Get with sales/end shift | shifts |
| GET/PUT | `/api/settings` | Read/update settings | settings/manageSettings |
| GET | `/api/reports` | Analytics (date range) | reports |
| GET | `/api/roles` | List roles | auth |
| GET | `/api/health` | DB connection status | none |

## Role Permissions

| Permission | Admin | Manager | Cashier | Waiter | Chef |
|-----------|-------|---------|---------|--------|------|
| dashboard | Yes | Yes | Yes | Yes | Yes |
| pos | Yes | Yes | Yes | Yes | No |
| products | Yes | Yes | No | No | No |
| categories | Yes | Yes | No | No | No |
| inventory | Yes | Yes | No | No | Yes |
| customers | Yes | Yes | No | No | No |
| sales | Yes | Yes | Yes | No | No |
| reports | Yes | Yes | No | No | No |
| settings | Yes | No | No | No | No |
| staff | Yes | No | No | No | No |
| tables | Yes | Yes | Yes | Yes | No |
| kitchen | Yes | Yes | Yes | Yes | Yes |
| shifts | Yes | Yes | Yes | Yes | Yes |
| manageProducts | Yes | Yes | No | No | No |
| manageCategories | Yes | Yes | No | No | No |
| manageStaff | Yes | No | No | No | No |
| manageSettings | Yes | No | No | No | No |
| manageTables | Yes | Yes | No | No | No |

## Security

- Passwords hashed with bcryptjs (10 rounds)
- `password_hash` never returned in API responses
- `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` server-side only
- All SQL queries use parameterized placeholders (`$1`, `$2`)
- Input sanitized via `sanitizeString()` (trimmed, max 1000 chars), `sanitizeNumber()`, `sanitizePositiveInt()`
- Order totals recalculated server-side using DB prices (not frontend values)
- Stock operations use `SELECT ... FOR UPDATE` for row-level locking
- Self-role-escalation and self-deletion prevention
- No `dangerouslySetInnerHTML` or `eval()` in codebase
- No CORS headers (same-origin API)

## Deployment

### Vercel (Recommended)

1. Push to GitHub/GitLab
2. Import project in [Vercel](https://vercel.com)
3. Set environment variables:
   - `DATABASE_URL` — PostgreSQL connection string (use a cloud provider like Supabase, Neon, or Railway)
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key
   - `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key
4. Deploy — migrations run automatically on first request

### Self-Hosted

```bash
npm run build
npm start
```

Required:
- Node.js 18+ runtime
- PostgreSQL accessible via `DATABASE_URL`
- Port 3000 (or set `PORT` env var)

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Deployment Checklist

- [ ] PostgreSQL database provisioned and accessible
- [ ] `DATABASE_URL` set with production credentials
- [ ] Supabase project created (if using auth)
- [ ] Supabase env vars set
- [ ] `npm run build` succeeds
- [ ] First request triggers auto-migration
- [ ] Verify `/api/health` returns `{"status":"connected"}`

## Known Limitations

- Turbopack production build fails on Windows (use `--webpack` flag)
- No real-time updates between browser tabs (requires manual refresh)
- Kitchen display uses 30-second polling, not WebSocket
- Receipt printing uses `window.print()` (browser print dialog)
- No PDF receipt export
- No multi-currency support (single currency per store)
- No offline mode — requires database connection

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (Webpack) |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | ESLint check |
| `npm run db:migrate` | Run migrations |
| `npm run db:seed` | Seed database |
| `npm run db:setup` | Migrate + seed |
