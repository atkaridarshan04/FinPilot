# FinPilot

A full-stack personal finance management platform built with a microservices architecture. FinPilot helps users track accounts, manage transactions, analyze spending, monitor investments, plan debt repayment, and manage subscriptions — all in one place.

---

## Features

- **Dashboard** — Personalized dashboards based on user profile (Student, Professional, Retiree, High Net Worth)
- **Accounts** — Connect and manage multiple financial accounts; view balances and account details
- **Transactions** — View, filter, and search transaction history across all accounts
- **Spending Analysis** — Visual breakdown of spending by category with charts and trends
- **Portfolio** — Track investment holdings, performance, and asset allocation
- **Holdings Overview** — Detailed view of individual holdings with P&L
- **Crypto Wallet** — Track cryptocurrency holdings
- **Debt Planner** — Plan and visualize debt repayment strategies
- **Insights** — AI-style financial insights and recommendations
- **Tools** — Financial calculators and planning utilities
- **Compliance** — Regulatory and consent management
- **Subscription** — Tiered plans (Free / Pro / Premium) with Razorpay payments
- **Admin Panel** — User management and platform oversight
- **Settings** — Profile, preferences, and account configuration

---

## Architecture

FinPilot is composed of 7 independent Node.js/Express microservices, a React SPA, and 4 infrastructure services — all orchestrated via Docker Compose.

```
┌─────────────────────────────────────────────────────────┐
│                    React Client (Nginx)                  │
│                       :80                               │
└──────────┬──────────────────────────────────────────────┘
           │ HTTP
┌──────────▼──────────────────────────────────────────────┐
│                    Microservices                         │
│                                                         │
│  auth-service        :3001   (JWT, OTP, bcrypt)         │
│  account-service     :3002   (accounts, balances)       │
│  transaction-service :3003   (transactions, analytics)  │
│  portfolio-service   :3004   (holdings, performance)    │
│  admin-service       :3005   (user management)          │
│  subscription-service:3006   (plans, Razorpay)          │
│  notification-service  —     (RabbitMQ consumer)        │
└──────────┬──────────────────────────────────────────────┘
           │
┌──────────▼──────────────────────────────────────────────┐
│                    Infrastructure                        │
│                                                         │
│  MySQL 8      :3306   (primary relational store)        │
│  Redis 7      :6379   (response caching)                │
│  RabbitMQ 3   :5672   (async event bus)                 │
│  MongoDB 7    :27017  (spending analytics)              │
└─────────────────────────────────────────────────────────┘
```

### Service Responsibilities

| Service | Port | Database | Responsibility |
|---|---|---|---|
| auth-service | 3001 | `finpilot_auth` | Registration, login, JWT issuance, OTP email verification |
| account-service | 3002 | `finpilot_accounts` | Financial account CRUD, balance tracking |
| transaction-service | 3003 | `finpilot_transactions` + MongoDB | Transaction history, spending aggregations |
| portfolio-service | 3004 | `finpilot_portfolio` | Investment holdings, portfolio performance |
| admin-service | 3005 | `finpilot_auth` | Admin user management, platform stats |
| subscription-service | 3006 | `finpilot_subscriptions` | Plan management, Razorpay payment processing |
| notification-service | — | — | Consumes RabbitMQ events, sends notifications |

### Event Bus

Services communicate asynchronously via RabbitMQ using the `finpilot.events` topic exchange. Published events include:

- `user.registered`
- `user.login`
- `subscription.activated`
- `subscription.cancelled`
- `subscription.resumed`

---

## Tech Stack

### Frontend
- **React 18** + **TypeScript 5** — UI framework
- **Vite 5** — Build tool and dev server
- **Tailwind CSS 3** + **shadcn/ui** — Styling and component primitives
- **Recharts** — Charts (line, bar, pie)
- **React Router DOM 6** — Client-side routing with protected routes
- **Lucide React** — Icons
- **Sonner** — Toast notifications
- **next-themes** — Dark mode (forced dark)

### Backend
- **Node.js** + **Express** — All microservices
- **mysql2** — MySQL client
- **mongoose** — MongoDB ODM (transaction-service)
- **ioredis** — Redis caching
- **amqplib** — RabbitMQ messaging
- **jsonwebtoken** + **bcryptjs** — Auth
- **nodemailer** — OTP emails via SMTP
- **razorpay** — Payment processing
- **helmet** + **express-rate-limit** — Security

### Infrastructure
- **MySQL 8** — Primary relational store (one database per service)
- **Redis 7** — TTL-based response caching
- **RabbitMQ 3** — Async event bus
- **MongoDB 7** — Pre-aggregated spending analytics
- **Docker / Docker Compose** — Containerisation and orchestration
- **Nginx** — Serves the React SPA in production

---

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/)
- Git

---

## Getting Started

### 1. Clone the repository

```bash
git clone <repo-url>
cd FinPilot
```

### 2. Configure environment variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env   # or edit .env directly
```

Key variables to configure:

| Variable | Description |
|---|---|
| `MYSQL_ROOT_PASSWORD` | MySQL root password |
| `DB_USER` / `DB_PASSWORD` | App database credentials |
| `MONGO_USER` / `MONGO_PASSWORD` | MongoDB credentials |
| `RABBITMQ_USER` / `RABBITMQ_PASSWORD` | RabbitMQ credentials |
| `JWT_SECRET` | Secret key for signing JWTs |
| `JWT_EXPIRES_IN` | Token expiry (e.g. `7d`) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | SMTP config for OTP emails |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay API keys |
| `CLIENT_URL` | Frontend URL (e.g. `http://localhost`) |
| `NGROK_URL` | Public base URL for the gateway (e.g. `https://xyz.ngrok-free.app` or `http://localhost:8080`). All `VITE_*_SERVICE_URL` build args are derived from this single variable. |

> **Security note:** Never commit your `.env` file. The `.gitignore` already excludes it.

### 3. Start all services

```bash
docker compose up --build
```

This will:
1. Start MySQL, Redis, RabbitMQ, and MongoDB with health checks
2. Run `init.sql` to create all databases and the app user
3. Build and start all 7 microservices
4. Build the React app and serve it via Nginx

### 4. Open the app

```
http://localhost
```

---

## Service URLs (local)

| Service | URL |
|---|---|
| Frontend | http://localhost |
| Auth | http://localhost:3001 |
| Accounts | http://localhost:3002 |
| Transactions | http://localhost:3003 |
| Portfolio | http://localhost:3004 |
| Admin | http://localhost:3005 |
| Subscriptions | http://localhost:3006 |
| RabbitMQ Management | http://localhost:15672 |

---

## Project Structure

```
FinPilot/
├── client/                        # React SPA
│   ├── src/
│   │   ├── pages/                 # Route-level page components
│   │   ├── components/            # Shared and dashboard components
│   │   │   ├── dashboards/        # Profile-specific dashboards
│   │   │   └── ui/                # shadcn/ui primitives
│   │   ├── api/                   # API client functions
│   │   ├── contexts/              # React context providers
│   │   ├── hooks/                 # Custom hooks
│   │   ├── types/                 # TypeScript types
│   │   └── utils/                 # Utility functions
│   ├── Dockerfile
│   └── nginx.conf
├── services/
│   ├── auth-service/
│   ├── account-service/
│   ├── transaction-service/
│   ├── portfolio-service/
│   ├── admin-service/
│   ├── subscription-service/
│   └── notification-service/
├── docs/
│   └── tech-stack.md
├── init.sql                       # Database and user initialisation
├── docker-compose.yml
└── .env
```

---

## Authentication Flow

1. User registers → auth-service hashes password (bcrypt, 12 rounds) and sends a 6-digit OTP via email
2. User verifies OTP → account activated
3. User logs in → auth-service issues a JWT (7-day expiry by default)
4. JWT is stored in `localStorage` and sent as `Authorization: Bearer <token>` on every request
5. Each microservice independently verifies the JWT using the shared `JWT_SECRET`

---

## Subscription Plans

Payments are handled by Razorpay. The flow:

1. Backend (subscription-service) creates a Razorpay order
2. Frontend opens the Razorpay checkout modal
3. On payment success, backend verifies the HMAC signature before activating the plan
4. Plan change events are published to RabbitMQ for downstream consumers

---

## Caching

Redis is used for TTL-based response caching across services:

| Service | Default TTL |
|---|---|
| account-service | 300s (5 min) |
| portfolio-service | 300s (5 min) |
| transaction-service | 120s (2 min) |
| admin-service | 60s (1 min) |

---

## Useful Commands

```bash
# Start in detached mode
docker compose up -d --build

# View logs for a specific service
docker compose logs -f auth-service

# Stop all services
docker compose down

# Stop and remove volumes (full reset)
docker compose down -v

# Rebuild a single service
docker compose up -d --build transaction-service
```

---

## Development (without Docker)

Each service can be run independently. From any service directory:

```bash
npm install
cp .env.example .env   # configure local env
npm run dev
```

For the frontend:

```bash
cd client
npm install
npm run dev            # starts Vite dev server on :5173
```

> You'll need MySQL, Redis, RabbitMQ, and MongoDB running locally or via Docker for the services to function.
