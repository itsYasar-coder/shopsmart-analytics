# ShopSmart Analytics

A premium, fully responsive **E-Commerce Sales Analytics System** built as a BCA final-year project. The frontend is a complete 9-page business-intelligence workspace; a Node.js + Express 5 backend serves the `shopsmart_analytics` MySQL database through a read-only REST API. When the backend is unreachable, the dashboard automatically falls back to a clearly-labelled demo dataset.

![Stack](https://img.shields.io/badge/React-19-149eca) ![Stack](https://img.shields.io/badge/TypeScript-5.x-3178c6) ![Stack](https://img.shields.io/badge/Vite-8-646cff) ![Stack](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4) ![Stack](https://img.shields.io/badge/Recharts-3-22c55e)

## What is included

- **Dashboard overview** — five KPI cards with trend indicators and sparklines, revenue/profit chart, category donut, best sellers, recent orders, and live business insights.
- **Sales Analytics** — daily, weekly, monthly and yearly views, revenue and profit trends, period-over-period comparison, channel mix, category revenue, margin trend and a detailed period table.
- **Products** — searchable and filterable catalog, price/cost, stock and revenue columns, plus working add, edit and delete flows with validation and toasts.
- **Categories** — category cards, revenue and profit breakdown, product counts, interactive donut/bar charts and growth comparison.
- **Orders** — status and payment filters, sorting, CSV export, a full detail drawer with customer information, itemised totals, fulfilment timeline and status updates.
- **Customers** — lifetime spend, order counts, VIP/returning/new segmentation, acquisition chart, customer directory, CSV export and a full profile drawer.
- **Reports** — five report types, custom date range, live preview, row expansion, CSV download and a print-to-PDF export view.
- **Settings** — profile editor, light/dark/system theme, dashboard preferences, notification toggles and demo-data reset.
- **Global search** — search products, orders and customers from any page with `Ctrl/Cmd + K`.
- **Responsive design** — dedicated two-row mobile top bar, collapsible desktop sidebar, mobile drawer navigation, scrollable data tables and zero page-level horizontal overflow.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 + Vite 8 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 + CSS variables |
| Routing | React Router v7 |
| Charts | Recharts v3 |
| Icons | Lucide React |
| Fonts | Inter Variable (self-hosted) |
| Exports | Native Blob CSV + browser print-to-PDF |
| Backend | Node.js + Express 5 · mysql2 · dotenv · CORS |
| Database | MySQL 8.4 · `shopsmart_analytics` (SELECT-only user) |
| Storage | `localStorage` for theme and preferences |

## Run the project

```bash
cd shopsmart-analytics
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

**Backend (second terminal)** — copy `.env.example` to `.env` at the project root and fill in your MySQL credentials first:

```bash
cd server
npm install
npm run dev        # API on http://localhost:4000/api (SELECT-only DB user)
```

`GET /api/health` reports API + database status. With the backend running, the dashboard loads **live MySQL data**; without it, the app automatically falls back to the labelled demo dataset.

Production checks:

```bash
npm run build     # TypeScript build + optimized production bundle
npm run preview   # preview the production build
npm run lint      # Oxlint
```

## Project structure

```text
src/
├── components/
│   ├── charts/          Recharts wrappers + shared chart theme/tooltip
│   ├── layout/          Sidebar, Topbar, GlobalSearch, AppLayout, ErrorBoundary
│   └── ui/              Reusable Button, Card, Modal, Table, Badge, StatCard, etc.
├── config/
│   └── navigation.ts    Navigation items, icons and page metadata
├── context/
│   ├── AppDataProvider       Mock products/orders + add/edit/delete operations
│   ├── DateRangeProvider     Global date-range selection
│   ├── PreferencesProvider   Persisted dashboard preferences
│   ├── ThemeProvider         Light/dark/system mode
│   └── ToastProvider         Global toast notifications
├── data/
│   └── mockData.ts      Seed products, customers and generated order history
├── hooks/               Click-outside + KPI formatting helpers
├── lib/
│   ├── analytics.ts     KPI, series, category, product and customer calculations
│   ├── date.ts          Date presets and granularity helpers
│   ├── export.ts        CSV and print-friendly PDF export
│   ├── format.ts        Currency/number formatting and CSV helpers
│   └── reports.ts       Report builders for all report types
├── pages/               One component per route
├── types/               Shared TypeScript interfaces
├── App.tsx              Route table
├── main.tsx             Provider composition
└── index.css            Tailwind v4 setup, design tokens, animations

server/                  Express 5 REST API (Node.js, ESM)
├── server.js            Entry point — CORS, routes, error handling
├── config/              env validation + mysql2 connection pool
├── routes/              /api/health, /api/analytics/*, /api/orders, /api/entities/*
├── controllers/         request/response handling
├── services/            Parameterized SQL queries (read-only)
└── middleware/          404 + central error handler
```

## Routing

`BrowserRouter` wraps the application in `App.tsx`. Every route renders inside `AppLayout`, which provides the sidebar, top bar, footer and animated page outlet.

| Path | Page |
| --- | --- |
| `/` | Dashboard |
| `/sales` | Sales Analytics |
| `/products` | Products |
| `/categories` | Categories |
| `/orders` | Orders |
| `/customers` | Customers |
| `/reports` | Reports |
| `/settings` | Settings |
| `*` | Not-found page |

## How the mock data works

`src/data/mockData.ts` generates the dataset **once at module load** using a seeded pseudo-random generator:

- 24 products across Electronics, Fashion, Home Appliances and Books.
- 32 customers with names, emails, cities and join dates.
- 6,800 orders over roughly 40 months, with weighted customers/categories, discounts, shipping, payment status and fulfilment status.
- Orders are sorted newest first and customer join dates are derived from their first order.

Every page imports data through `AppDataProvider`, so the KPI cards, charts, tables, reports and customer profiles are all calculated from the same orders. That is why changing an order status immediately updates revenue and fulfilment figures. Product/order edits live in React state for the session.

**Live mode** — `AppDataProvider` first tries to load entities from the backend API (`/api/entities/*`). When the backend is unreachable, the app automatically falls back to the mock dataset and the UI clearly switches to demo labels (header badge, sidebar, footer). It never shows demo data as live.

## How the charts work

Chart components live in `src/components/charts`. Each chart receives pre-aggregated data and uses `ResponsiveContainer`, so it resizes with its card.

- **Area/bar/line** — `RevenueTrendChart` and `SalesOverviewChart` show revenue, profit and previous-period comparisons.
- **Donut** — `DonutChart` renders category, channel and customer-segment distribution.
- **Bar** — `CategoryBarChart`, `ComparisonChart` and `CustomerMixChart`.
- **Sparklines** — lightweight inline SVG trend lines inside KPI cards.

`src/lib/analytics.ts` performs the calculations (bucketing by day/week/month/year, category revenue allocation, growth, customer segmentation). `chartTheme.ts` supplies light/dark-aware colors, and `ChartTooltip.tsx` gives every chart a consistent styled tooltip.

## Exports

- **CSV** — built in the browser with a `Blob`, so no server is required.
- **PDF** — opens a branded, print-optimised report window and triggers the browser print dialog; choose **Save as PDF**.

## Phase status

- **Phase 1 — Frontend workspace**: complete (mock data engine, 9 pages, charts, CSV/PDF exports).
- **Phase 2 — Backend & live data**: complete (Express 5 + MySQL REST API in `server/`, live integration with automatic demo fallback, schema-verified SQL).
- **Next**: authentication with role-based access, read-write CRUD APIs (the DB user is currently SELECT-only), scheduled reports, and cloud deployment of the backend (Vercel frontend is already live).

## Deployment

- **Frontend** — auto-deploys to Vercel from `main` (https://shopsmart-analytics.vercel.app). Optional env var: `VITE_API_BASE_URL` (defaults to `http://localhost:4000/api`).
- **Backend** — deploy `server/` to Render/Railway (start command `npm start`, root directory `server`) and point `VITE_API_BASE_URL` at it.
- **Database** — use a managed MySQL (e.g. Aiven free tier); import the schema dump with `mysqldump`. Keep the app user SELECT-only.

## Presentation tips

1. Start on the dashboard and change the date range from the top bar — KPIs and charts recalculate.
2. Open **Products**, add a product, edit its price, then delete it.
3. Open **Orders**, click an order, update its status and save — the toast confirms the change and KPIs refresh.
4. Toggle dark mode and resize the browser to show the mobile layout.
5. Open **Reports**, pick a report type, generate it, preview the rows, then export CSV or PDF.
6. Use `Ctrl/Cmd + K` to demonstrate global search across the workspace.

---

Built as a BCA final-year project demonstration. All company names, customers and transactions are fictional.
