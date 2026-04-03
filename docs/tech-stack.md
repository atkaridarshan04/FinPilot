# FinPilot — Tech Stack

## Frontend

| Technology | Version | Where Used | How |
|---|---|---|---|
| **React** | 18 | `client/src` | UI framework — all pages and components |
| **TypeScript** | 5 | `client/src/**/*.tsx` | Type safety across all frontend code |
| **Vite** | 5 | `client/vite.config.ts` | Build tool and dev server; bakes `VITE_*` env vars at build time |
| **Tailwind CSS** | 3 | `client/tailwind.config.ts`, all TSX | Utility-first styling; all layout, spacing, color via CSS variables |
| **shadcn/ui** | — | `client/src/components/ui/` | Pre-built accessible component primitives (Button, Card, Dialog, Tabs, etc.) built on Radix UI |
| **Radix UI** | — | via shadcn/ui | Headless accessible primitives — tooltips, dialogs, dropdowns, selects |
| **Recharts** | — | Transactions, SpendingAnalysis, Portfolio, HoldingsOverview, dashboards | Line, Bar, Pie charts with custom dark tooltips |
| **React Router DOM** | 6 | `App.tsx` | Client-side routing; protected routes via `ProtectedRoute` / `AdminRoute` wrappers |
| **TanStack Query** | 5 | `App.tsx` | `QueryClientProvider` wraps the app; available for future data fetching |
| **next-themes** | — | `ThemeProvider.tsx` | Theme management; forced to `dark` via `forcedTheme` |
| **Lucide React** | — | All pages and components | Icon library |
| **Sonner** | — | `sonner.tsx`, all pages | Toast notifications |
| **class-variance-authority** | — | `button.tsx`, shadcn components | Variant-based className composition |
| **clsx / tailwind-merge** | — | `lib/utils.ts` | Conditional className merging via `cn()` |

---

## Backend — Microservices (Node.js / Express)

All services share the same base pattern: Express + CORS + Helmet + Morgan + JWT auth middleware.

| Service | Port | Database(s) | Key Libraries |
|---|---|---|---|
| **auth-service** | 3001 | MySQL (`finpilot_auth`) | bcryptjs, jsonwebtoken, nodemailer |
| **account-service** | 3002 | MySQL (`finpilot_accounts`) | mysql2, redis, amqplib |
| **transaction-service** | 3003 | MySQL (`finpilot_transactions`) + MongoDB | mysql2, mongoose, redis, amqplib |
| **portfolio-service** | 3004 | MySQL (`finpilot_portfolio`) | mysql2, redis, amqplib |
| **admin-service** | 3005 | MySQL (`finpilot_auth`) | mysql2, redis, amqplib |
| **subscription-service** | 3006 | MySQL (`finpilot_subscriptions`) + in-memory | razorpay, amqplib, express-rate-limit |
| **notification-service** | — | — | amqplib (consumer only, no HTTP port) |

---

## Infrastructure

| Technology | Where | How |
|---|---|---|
| **MySQL 8** | `docker-compose.yml` → `mysql` service | Primary relational store for all services; each service owns its own database, created via `init.sql` |
| **Redis 7** | `docker-compose.yml` → `redis` service | Response caching in account, transaction, portfolio, admin services; TTL-based cache invalidation |
| **RabbitMQ 3** | `docker-compose.yml` → `rabbitmq` service | Async event bus using topic exchange `finpilot.events`; events: `user.registered`, `user.login`, `subscription.activated`, `subscription.cancelled`, `subscription.resumed` |
| **MongoDB 7** | `docker-compose.yml` → `mongo` service | Stores pre-aggregated spending analytics documents in `finpilot_analytics` (used by transaction-service) |
| **Docker / Docker Compose** | `docker-compose.yml`, each service `Dockerfile` | Containerises all 7 services + 4 infra containers; health checks ensure services wait for dependencies |
| **Nginx** | `client/nginx.conf`, `client/Dockerfile` | Serves the built React SPA in production; `try_files` for SPA routing |

---

## Payments

| Technology | Where | How |
|---|---|---|
| **Razorpay** | `subscription-service`, `client/index.html` | Payment gateway; `checkout.js` loaded via CDN in `index.html`; backend creates orders, frontend opens Razorpay modal, backend verifies HMAC signature |

---

## Auth & Security

| Technology | Where | How |
|---|---|---|
| **JWT (jsonwebtoken)** | auth-service issues, all services verify | Stateless auth; token stored in `localStorage`; sent as `Authorization: Bearer <token>` header |
| **bcryptjs** | auth-service | Password hashing (12 rounds) and OTP hash storage |
| **Nodemailer** | auth-service | Sends 6-digit OTP emails via SMTP (Gmail by default) for email verification |
| **Helmet** | All services | Sets secure HTTP headers |
| **express-rate-limit** | subscription-service | 60 req/min rate limit on `/api/subscriptions` |

---

## Dev Tooling

| Technology | Where | How |
|---|---|---|
| **ESLint** | `client/eslint.config.js` | Linting for the React/TS client |
| **PostCSS** | `client/postcss.config.js` | Required by Tailwind |
| **tailwindcss-animate** | `tailwind.config.ts` | Accordion and other CSS animations |
