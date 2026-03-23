# FX Trading App — Backend

A backend API for an FX Trading application built with **NestJS**, **TypeORM**, and **MySQL**. Users can register, fund wallets, and trade currencies in real time using live FX rates.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | NestJS |
| ORM | TypeORM |
| Database | MySQL |
| Auth | JWT + Passport |
| FX Rates | ExchangeRate-API (with in-memory cache) |
| Email | Nodemailer (Gmail SMTP) |
| Docs | Swagger (`/api/docs`) |

---

## Setup Instructions

### 1. Prerequisites

- Node.js >= 18
- MySQL running locally (or Docker)
- An [ExchangeRate-API](https://www.exchangerate-api.com) free account (for live rates)
- A Gmail account with an App Password (for email OTP)

### 2. Clone & Install

```bash
git clone https://github.com/your-username/fx-trading-app.git
cd fx-trading-app
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
DB_NAME=fx_trading_db

JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d

MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your_email@gmail.com
MAIL_PASS=your_gmail_app_password
MAIL_FROM=FX App <your_email@gmail.com>

FX_API_KEY=your_exchangerate_api_key
FX_API_URL=https://v6.exchangerate-api.com/v6
FX_CACHE_TTL=600
```

### 4. Create MySQL Database

```sql
CREATE DATABASE fx_trading_db;
```

### 5. Run the App

```bash
# Development (auto-restarts + auto-syncs DB schema)
npm run start:dev

# Production
npm run build && npm start
```

The app starts at `http://localhost:3000`.  
Swagger UI is at `http://localhost:3000/api/docs`.

### 6. Run Tests

```bash
npm test
```

---

## API Documentation

Full interactive docs are available at `/api/docs` via Swagger.

### Auth Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/auth/register` | Register with email + password, receive OTP | — |
| POST | `/auth/verify` | Verify OTP to activate account | — |
| POST | `/auth/login` | Login and get JWT token | — |
| POST | `/auth/resend-otp` | Resend OTP to email | — |

### Wallet Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/wallet` | View all currency balances | ✅ JWT |
| POST | `/wallet/fund` | Fund wallet (any supported currency) | ✅ JWT |
| POST | `/wallet/convert` | Convert between two currencies | ✅ JWT |
| POST | `/wallet/trade` | Trade currencies (NGN ↔ USD, EUR, etc.) | ✅ JWT |

### FX Rate Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/fx/rates?base=NGN` | All rates relative to base currency | ✅ JWT |
| GET | `/fx/pair?from=NGN&to=USD` | Rate for a specific pair | ✅ JWT |
| GET | `/fx/currencies` | List all supported currencies | ✅ JWT |

### Transaction Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/transactions?page=1&limit=20&type=trade` | Transaction history with pagination | ✅ JWT |

---

## Sample Request Flow

### 1. Register
```http
POST /auth/register
{ "email": "alice@example.com", "password": "Secret123!" }
```

### 2. Verify OTP
```http
POST /auth/verify
{ "email": "alice@example.com", "otp": "847261" }
```

### 3. Login
```http
POST /auth/login
{ "email": "alice@example.com", "password": "Secret123!" }
→ { "access_token": "eyJhbG..." }
```

### 4. Fund Wallet
```http
POST /wallet/fund
Authorization: Bearer <token>
{ "currency": "NGN", "amount": 50000 }
```

### 5. Convert 1000 NGN to USD
```http
POST /wallet/convert
Authorization: Bearer <token>
{ "fromCurrency": "NGN", "toCurrency": "USD", "amount": 1000 }
```

### 6. Trade 50 EUR to NGN
```http
POST /wallet/trade
Authorization: Bearer <token>
{ "fromCurrency": "EUR", "toCurrency": "NGN", "amount": 50 }
```

---

## Supported Currencies

`NGN`, `USD`, `EUR`, `GBP`, `CAD`, `AUD`, `JPY`, `CHF`, `CNY`, `ZAR`

---

## Key Assumptions

1. **Wallet initialization**: A zero-balance NGN wallet is auto-created on registration. Other currencies are created on first credit.
2. **FX Rate caching**: Rates are cached in-memory for 10 minutes (configurable via `FX_CACHE_TTL`) to reduce API calls and improve performance.
3. **Fallback rates**: If the FX API is unreachable, approximate hardcoded rates are used so the app remains functional. These are clearly logged as fallback rates.
4. **Convert vs Trade**: Both operations perform the same balance operation. `convert` is used for general currency exchange; `trade` is semantically for active FX trading. Both are recorded in transaction history with different types.
5. **No spread/fee**: No trading fee or spread is applied. In production, a fee model could be added to the conversion logic.
6. **OTP delivery failure**: If email sending fails (e.g., misconfigured SMTP), the OTP is logged to console in development mode so the flow isn't blocked during testing.
7. **Decimal precision**: Balances are stored with 6 decimal places. Converted amounts are rounded to 6 decimal places.
8. **Database sync**: `synchronize: true` is enabled in development for convenience. In production, use TypeORM migrations.

---

## Architectural Decisions

### Multi-Currency Wallet Design
Rather than a single `balance` column on the user, a separate `wallet_balances` table holds one row per `(user, currency)` pair. This makes it trivial to add new currencies and query specific balances efficiently.

### Atomic Operations / Race Condition Prevention
All balance mutations (fund, convert, trade) are wrapped in a `DataSource.transaction()` with `pessimistic_write` locks. This prevents double-spending even under concurrent requests.

### Caching FX Rates
Rates are cached in-memory using NestJS's `CacheManager`. The TTL defaults to 10 minutes. For higher traffic scenarios, this can be swapped for Redis by changing the `CacheModule` config — the service interface remains unchanged.

### Graceful FX API Failure
The `FxService` catches all API errors and falls back to hardcoded approximate rates rather than crashing the request. All fallback usage is logged as warnings.

### Modular Structure
Each domain (`auth`, `wallet`, `fx`, `transactions`, `users`) is an independent NestJS module. This makes it easy to extract, test, or swap individual parts.

---

## Scaling Considerations

- **Horizontal scaling**: All state is in MySQL (stateless app). Multiple instances can run behind a load balancer.
- **Redis cache**: Replace `CacheModule.register()` with `cache-manager-redis-store` for shared rate caching across instances.
- **DB read replicas**: Use TypeORM's replica support for separating read queries (transaction history) from write queries.
- **Queue for emails**: Move OTP emails to a job queue (e.g., BullMQ) so registration doesn't block on email delivery.
- **Rate limiting**: Add `@nestjs/throttler` to protect auth endpoints from brute-force attacks.

---

## Project Structure

```
src/
├── auth/            # Registration, OTP, Login, JWT Strategy
├── users/           # User entity + service
├── wallet/          # Balances, Fund, Convert, Trade
├── fx/              # FX rate fetching + caching
├── transactions/    # Transaction history + logging
└── common/
    ├── guards/      # JwtAuthGuard
    └── decorators/  # @CurrentUser()
test/
├── wallet.service.spec.ts
└── auth.service.spec.ts
```
