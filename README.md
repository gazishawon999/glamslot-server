# GlamSlot Server

The GlamSlot REST API — the Express backend for the salon appointment booking
platform. It provides authentication (Better Auth + JWT), service catalog and
administration, appointment booking and management, customer/admin dashboards,
user and profile management, Stripe Checkout payments with verified webhooks,
and a read-only admin transactions API.

The matching frontend lives in the separate `glamslot-client` repository.

## Implemented Features

- **Authentication** — email/password accounts and optional Google OAuth via
  Better Auth (MongoDB adapter); official JWT plugin/JWKS so other services
  can verify tokens without a shared custom secret. Every protected request
  re-checks the database record for live `role` and blocked-status, so role
  changes and blocks apply immediately.
- **Authorization** — customer/admin route protection (`authenticate` +
  `authorize(...)`), blocked-user rejection, and ownership-scoped queries
  (customers only ever see their own appointments).
- **Services** — public active-service listing with search, category filter,
  sorting, and pagination; featured services and category counts; admin
  create/update/activate-deactivate/delete (deletion is refused while active
  appointments exist).
- **Image upload** — server-side only: clients upload a file to this API,
  which validates it and forwards it to ImgBB, returning the hosted URL. The
  ImgBB key never reaches the browser.
- **Appointments** — availability per service/date, booking with duplicate
  active-slot protection, customer list/detail/cancel, and admin
  confirm/cancel management.
- **Users & profiles** — `GET/PATCH /api/users/me` and avatar upload;
  admin user listing with search/pagination and block/unblock controls
  (which also terminate the target's sessions).
- **Dashboards** — customer booking/payment statistics and admin salon
  statistics, including a real successful-payments count.
- **Payments** — Stripe-hosted Checkout session creation with server-side
  pricing, signature-verified `checkout.session.completed` /
  `checkout.session.expired` webhook processing, idempotent transaction
  records, and admin transaction listing.
- **Cross-cutting** — strict Zod validation, sanitized error envelope,
  pagination metadata (`page`, `limit`, `total`, `totalPages`), Helmet,
  CORS allow-list, and rate limiting.

## Technology Stack

| Technology | Version / notes |
|---|---|
| Node.js | Current LTS recommended (no `engines` pin in `package.json`) |
| Express | ^5.3.0 (ESM, `"type": "module"`) |
| MongoDB / Mongoose | mongodb ^7.10.1, mongoose ^9.13.6 |
| Better Auth | ^1.7.30 with `@better-auth/mongo-adapter`; official JWT plugin (JWKS via `jose` ^6.3.1) |
| Validation | Zod ^4.6.7 (strict body schemas) |
| Payments | Stripe ^23.3.0 (Checkout + webhooks) |
| Images | ImgBB over HTTP fetch, uploads via Multer ^2.5.0 (memory storage) |
| Security/utilities | helmet ^9.0.0, cors ^2.8.6, express-rate-limit ^8.7.6, morgan ^1.12.1, cookie-parser ^1.4.7, dotenv ^18.0.10 |

## Prerequisites

- Node.js (current LTS) and npm
- A MongoDB database (Atlas recommended) — see [MongoDB Setup](#mongodb-setup)
- Optional, feature-dependent accounts: Stripe (test mode for local work),
  ImgBB API key, Google OAuth client

## Installation and Setup

```powershell
cd glamslot-server
npm install
Copy-Item .env.example .env
```

Then fill in real values in `.env` (never commit it). At minimum supply the
required variables below. Start the server with `npm run dev` and confirm
`GET http://localhost:5000/api/health` returns `status: "ok"`.

## Environment Variable Reference

All variables are **server-only**; none are exposed to the browser. "Required"
means startup fails fast without a non-empty value. Optional variables fall
back to the defaults shown from `src/config/env.js`.

### Application / server

| Variable | Required? | Purpose & default |
|---|---|---|
| `NODE_ENV` | Required | `development`, `test`, or `production` (validated; anything else aborts startup) |
| `PORT` | Required | Listen port (positive number), e.g. `5000` |
| `APP_NAME` | Required | Display name used in startup logs, e.g. `GlamSlot API` |
| `CLIENT_URL` | Required | Frontend origin; the sole CORS-allowed origin and Better Auth trusted origin, e.g. `http://localhost:3000` |
| `SERVER_URL` | Required | This API's own base URL, e.g. `http://localhost:5000` |

### Rate limiting

| Variable | Required? | Default |
|---|---|---|
| `RATE_LIMIT_WINDOW_MS` | Optional | `900000` (15 minutes) |
| `RATE_LIMIT_MAX` | Optional | `100` requests per window per IP on `/api` (the Stripe webhook path is exempt) |

### MongoDB

| Variable | Required? | Purpose |
|---|---|---|
| `MONGODB_URI` | Required | Connection string, e.g. `mongodb://127.0.0.1:27017` or an Atlas `mongodb+srv://…` URI |
| `MONGODB_DB_NAME` | Required | Database name, e.g. `glamslot` |
| `AUTH_DB_TRANSACTIONS` | Optional, default `false` | Passes the Mongo client to the Better Auth adapter for transactional auth operations. **Requires a replica set/sharded cluster when `true`**; keep `false` for standalone MongoDB. (Webhook payment processing separately uses Mongo transactions and also needs a transaction-capable deployment such as Atlas.) |

### Better Auth and JWT

| Variable | Required? | Purpose & default |
|---|---|---|
| `BETTER_AUTH_SECRET` | Required | Signing secret; **must be at least 32 characters** — shorter values abort startup with a sanitized error. Generate a long random value locally; rotating it invalidates existing sessions/tokens |
| `BETTER_AUTH_URL` | Optional | Auth base URL; defaults to `SERVER_URL` |
| `BETTER_AUTH_JWT_ISSUER` | Optional | JWT `iss` claim; defaults to `BETTER_AUTH_URL` |
| `BETTER_AUTH_JWT_AUDIENCE` | Optional | JWT `aud` claim; defaults to `BETTER_AUTH_URL` |
| `BETTER_AUTH_JWT_EXPIRES_IN` | Optional | Access-token lifetime; default `15m` |

### Google OAuth (optional — blank disables)

| Variable | Required? | Purpose & default |
|---|---|---|
| `GOOGLE_CLIENT_ID` | Optional pair | Google OAuth client ID; feature enabled only when **both** ID and secret are set |
| `GOOGLE_CLIENT_SECRET` | Optional pair | Google OAuth client secret |
| `GOOGLE_OAUTH_CALLBACK_URL` | Optional | Redirect URI; defaults to `<BETTER_AUTH_URL>/api/auth/callback/google`. Must match the URI registered in Google Console |

### Stripe (optional — blank disables payments)

| Variable | Required? | Purpose & default |
|---|---|---|
| `STRIPE_SECRET_KEY` | Optional | Server-side Stripe key (test mode `sk_test_…` locally). Empty ⇒ checkout creation is unavailable |
| `STRIPE_WEBHOOK_SECRET` | Optional | Webhook signing secret (`whsec_…`). Empty ⇒ webhook endpoint refuses events |
| `STRIPE_CURRENCY` | Optional | Three-letter currency code. **Code default is `bdt`** (note: `.env.example` still shows `usd`; the code/.env value wins — set explicitly what you intend) |
| `STRIPE_SUCCESS_URL` | Optional | Checkout success return URL. Default: `<CLIENT_URL>/payment/success?session_id={CHECKOUT_SESSION_ID}`. **When set explicitly it must contain the `{CHECKOUT_SESSION_ID}` placeholder**, or the success page receives no session ID |
| `STRIPE_CANCEL_URL` | Optional | Checkout cancel return URL. Default: `<CLIENT_URL>/payment/cancel` |

### ImgBB and upload limits (optional — blank key disables uploads)

| Variable | Required? | Purpose & default |
|---|---|---|
| `IMGBB_API_KEY` | Optional | ImgBB API key (server-only). Empty ⇒ image uploads return `503 Image upload is not configured` |
| `IMGBB_UPLOAD_URL` | Optional | Default `https://api.imgbb.com/1/upload` |
| `UPLOAD_MAX_FILE_SIZE_MB` | Optional | Max upload size in MB; default `5` |

### Admin bootstrap (optional)

| Variable | Required? | Purpose |
|---|---|---|
| `ADMIN_BOOTSTRAP_EMAILS` | Optional | Comma-separated allow-list of existing account emails eligible for promotion via `npm run bootstrap:admin` |
| `ADMIN_BOOTSTRAP_SECRET` | Optional | Extra guard: when set, the CLI must also receive a matching `--secret=…` |

> Note: `.env.example` is a starting template; a few of its comments/examples
> predate shipped features. This README documents the verified code behavior
> where they differ (notably `STRIPE_CURRENCY` and the success-URL placeholder).

## MongoDB Setup

- Any MongoDB reachable at `MONGODB_URI` works for normal operations; the
  server connects to databases for both Mongoose models and the Better Auth
  adapter at startup and **aborts before listening** if a connection fails.
- `MONGODB_DB_NAME` selects the database (e.g. `glamslot`).
- **Transactions:** Stripe webhook processing updates the appointment and
  inserts the transaction record inside a MongoDB transaction, so the
  deployment must support transactions — in practice Atlas (replica-set
  backed) or a local replica set. A standalone `mongod` cannot run that path.
  `AUTH_DB_TRANSACTIONS=true` additionally enables transactional behavior in
  the Better Auth adapter and likewise requires a replica set/sharded cluster.
- Domain indexes (including the partial unique slot index and transaction
  idempotency indexes) are declared in the Mongoose models and created by
  Mongoose automatically.

## Authentication and Authorization

- Better Auth (`src/config/auth.js`) serves all `/api/auth/*` routes with the
  MongoDB adapter. `role` and `isBlocked` are server-controlled fields:
  sign-up cannot set them (forced defaults: customer, not blocked).
- The official JWT plugin issues short-lived access tokens (JWKS); API routes
  verify them with `authenticate`, which then re-reads the user record to
  enforce current role and blocked status. `authorize("customer" | "admin")`
  gates role-specific routes. Blocked users are rejected, and admin
  block/unblock terminates the target's sessions.
- Google OAuth is enabled only when both Google variables are set; the
  redirect URI defaults to `<BETTER_AUTH_URL>/api/auth/callback/google` and
  trusted origins are `CLIENT_URL` and `BETTER_AUTH_URL`.
- **Admin bootstrap (maintainer CLI only, never public registration):**
  create the account normally first, add its email to
  `ADMIN_BOOTSTRAP_EMAILS`, then run:

  ```powershell
  npm run bootstrap:admin -- --email=you@example.com
  # if ADMIN_BOOTSTRAP_SECRET is set, also pass --secret=<value>
  ```

  The command promotes the existing account to admin; it never creates
  accounts and refuses emails outside the allow-list.

## API Overview

All routes are mounted under `/api`. Responses use the envelope
`{ success, message, data }` (errors add `errors[]`); list endpoints include
`data.pagination = { page, limit, total, totalPages }`.

| Prefix | Purpose | Representative endpoints |
|---|---|---|
| `/api/health` | Liveness + DB state (`200` ok / `503` degraded) | `GET /` |
| `/api/auth/*` | Better Auth handlers (sign-up/in/out, session, Google OAuth) | `POST /api/auth/sign-up/email`, `GET /api/auth/ok` |
| `/api/auth-test` | JWT/authorization diagnostics | `GET /me`, `GET /customer`, `GET /admin`, `GET /any` |
| `/api/services` | Public catalog | `GET /`, `GET /categories`, `GET /featured`, `GET /:id` |
| `/api/admin/services` | Admin CRUD (JWT admin) | `POST /`, `GET /`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id` |
| `/api/uploads` | Admin image upload (server forwards to ImgBB) | `POST /image` |
| `/api/appointments` | Slots, booking, customer management | `GET /slots`, `GET /my`, `GET /my/:id`, `POST /`, `PATCH /:id/cancel` |
| `/api/admin/appointments` | Admin appointment management | `GET /`, `GET /:id`, `PATCH /:id/confirm`, `PATCH /:id/cancel` |
| `/api/users` | Own profile (JWT) | `GET /me`, `PATCH /me`, `PATCH /me/image` |
| `/api/admin/users` | Admin user controls | `GET /`, `PATCH /:id/block-status` |
| `/api/dashboard/…` | Statistics (mounted at API root) | `GET /api/dashboard/customer/stats`, `GET /api/admin/dashboard/stats` |
| `/api/payments` | Stripe Checkout + webhook | `POST /create-checkout-session`, `GET /checkout-session/:sessionId`, `POST /webhook` |
| `/api/admin/transactions` | Successful payments (admin, read-only) | `GET /` (search + pagination) |

`GET /` on the server root returns a small "API is running" status payload.

## Appointment Booking Rules

- Timezone is fixed to `Asia/Dhaka` (`SALON_TIME_ZONE`); bookable dates run
  from today through today + 180 days (`BOOKING_HORIZON_DAYS`).
- Hourly slots (10): `10:00 AM - 11:00 AM` … `7:00 PM - 8:00 PM`.
- New appointments default to `appointmentStatus: "pending"` and
  `paymentStatus: "unpaid"`, snapshotting service name/price/duration at
  booking time.
- Duplicate prevention: a partial unique index on
  `{ serviceId, appointmentDate, timeSlot }` applies while status is
  `pending`/`confirmed`; cancelling releases the slot. The API also returns a
  friendly `409` pre-check.
- Customers can cancel only their own `pending` appointments. Admins can
  confirm `pending → confirmed` and cancel `pending|confirmed → cancelled`.
  Transitions are atomic single-document updates guarded by expected status.
- Payment is possible only for `confirmed` + `unpaid` appointments, and only
  the verified webhook can mark an appointment paid.

## Payment Integration

- **Checkout creation** (`POST /api/payments/create-checkout-session`,
  customer JWT): verifies ownership and eligibility, claims the appointment's
  checkout slot with a stable idempotency key, and creates a Stripe-hosted
  Checkout Session priced from the appointment's snapshot price in
  `STRIPE_CURRENCY` (converted to minor units server-side). The client is
  redirected; no card data touches this server.
- **Webhook** (`POST /api/payments/webhook`): the raw request body is captured
  only for this path and verified with `constructEvent` against
  `STRIPE_WEBHOOK_SECRET` before any writes. `checkout.session.completed`
  validates amount/currency/status/metadata, then — inside one Mongo
  transaction — marks the appointment paid, stamps `paidAt`, and inserts the
  transaction record. Unique indexes on the Stripe event and checkout-session
  IDs make replays idempotent. `checkout.session.expired` releases the stored
  pending session. Payments arriving after cancellation are kept as flagged
  reconciliation records instead of resurrecting the appointment.
- **Lookup** (`GET /api/payments/checkout-session/:sessionId`) lets the
  frontend verify the final state after redirect.
- **Local testing:** use Stripe test-mode keys and forward events with the
  Stripe CLI, e.g.
  `stripe listen --events checkout.session.completed,checkout.session.expired --forward-to http://localhost:5000/api/payments/webhook`,
  and put the printed `whsec_…` value in `.env`.

## Image Upload

- Flow: client → `POST /api/uploads/image` (admin) or multipart field `image`
  on service/profile endpoints → Multer memory storage → ImgBB API → hosted
  URL stored on the record. The ImgBB key is server-only.
- Validation: JPEG, PNG, or WebP only (`415` otherwise); size limited by
  `UPLOAD_MAX_FILE_SIZE_MB` (default 5 MB, `413` when exceeded); one file.
- Failure behavior: missing ImgBB key ⇒ `503`; ImgBB/network failure ⇒ `502`
  with a sanitized message (the API stays usable without images).

## Running the Server

| Command | Description |
|---|---|
| `npm run dev` | Start with `node --watch` (auto-restart on changes) |
| `npm start` | Start normally (`node src/server.js`) |
| `npm run check` | Syntax-check every source file with `node --check` |
| `npm run bootstrap:admin -- --email=…` | Promote an existing allow-listed account to admin |

There is **no automated test suite**: `npm test` is the default npm
placeholder that exits with an error. `npm run check` plus the health
endpoint are the built-in sanity checks.

## Project Structure

```text
glamslot-server/
├── scripts/
│   └── bootstrap-admin.js      # maintainer-only admin promotion CLI
├── src/
│   ├── app.js                  # Express app: CORS, Helmet, limits, mounts
│   ├── server.js               # DB-gated startup + graceful shutdown
│   ├── config/                 # env, database, auth-database, auth (Better Auth)
│   ├── constants/              # appointment slots, timezone, horizon
│   ├── middleware/             # authenticate, authorize, validate, upload,
│   │                           # error-handler, not-found, request-logger
│   ├── models/                 # service, appointment, transaction (+ DTOs)
│   ├── routes/                 # health, auth-test, services, admin-services,
│   │                           # uploads, appointments, admin-appointments,
│   │                           # users, admin-users, dashboard, payments,
│   │                           # admin-transactions
│   ├── services/               # stripe, imgbb integrations
│   ├── utils/                  # errors, query/pagination helpers, user utils
│   └── validators/             # Zod schemas (service, appointment, user, payment)
├── .env.example
└── package.json
```

## Security and Operational Notes

- Helmet headers, `x-powered-by` disabled, CORS allow-list limited to
  `CLIENT_URL` with credentials, and `trust proxy` enabled only in production.
- Rate limiting on `/api` (defaults above) with the webhook path exempted by
  exact path so Stripe retries are never throttled; webhook integrity comes
  from signature verification instead.
- All inputs are Zod-validated (bodies strict); unknown query keys are
  stripped and handlers only use validated fields. Errors return a sanitized
  envelope — stack traces and internals are not exposed to clients.
- Secrets live only in `.env` and server code paths; DTOs whitelist fields
  (e.g. transactions never expose internal Stripe event IDs).
- Startup is database-gated (the process exits before listening if MongoDB is
  unreachable) and shutdown is graceful on `SIGINT`/`SIGTERM`, closing HTTP
  and both database connections. Morgan request logging is enabled via the
  request-logger middleware.
  These measures harden the API; they are not a guarantee of absolute security.

## Troubleshooting

- **Process exits immediately / "Startup aborted":** a required env var is
  missing/invalid, or MongoDB is unreachable. Check `.env` names first
  (especially `BETTER_AUTH_SECRET` length ≥ 32), then Atlas network access /
  credentials, then `GET /api/health` once running.
- **CORS or sign-in failures from the frontend:** `CLIENT_URL` must exactly
  match the frontend origin (scheme + host + port), and Better Auth trusted
  origins are `CLIENT_URL`/`BETTER_AUTH_URL`. Restart after changing env.
- **Google OAuth redirect errors:** register
  `<BETTER_AUTH_URL>/api/auth/callback/google` in Google Console and ensure
  both Google variables are set on the server.
- **Uploads return 503/502:** `503` means `IMGBB_API_KEY` is unset; `502`
  means ImgBB/network failed — check the key and upstream status. Also verify
  type (JPEG/PNG/WebP) and the `UPLOAD_MAX_FILE_SIZE_MB` limit.
- **Webhook returns 400/503:** `503` ⇒ `STRIPE_WEBHOOK_SECRET` unset;
  `400` ⇒ signature mismatch — use the secret belonging to the listener that
  forwarded the event (Stripe CLI vs. Dashboard endpoint), and ensure nothing
  rewrites the raw body for `/api/payments/webhook`.
- **Transaction errors on payment processing:** the deployment must support
  MongoDB transactions (Atlas/replica set). Standalone MongoDB cannot run the
  webhook transaction path; `AUTH_DB_TRANSACTIONS` has the same requirement.
- **Port conflicts:** change `PORT` (and `SERVER_URL`/`BETTER_AUTH_URL` to
  match) if 5000 is taken.

## Deployment Notes

For production, without inventing any specific live URLs:

- Provide all required env vars securely via the host's secret management;
  set `NODE_ENV=production`, a ≥32-character `BETTER_AUTH_SECRET`, and real
  `CLIENT_URL`/`SERVER_URL`/`BETTER_AUTH_URL` origins.
- Use an Atlas (or replica-set/sharded) MongoDB so transaction-dependent
  paths work; allow the host's egress in Atlas network access.
- Create/select the evaluator admin through the bootstrap CLI flow
  (allow-list + `npm run bootstrap:admin`), never via public registration.
- If Google login is enabled, register the production callback URI in Google
  Console; keep both Google variables server-side.
- For payments, switch to live-mode Stripe keys, register the production
  webhook endpoint (`https://<your-api-host>/api/payments/webhook`) for
  `checkout.session.completed` and `checkout.session.expired`, store its
  signing secret, and set `STRIPE_SUCCESS_URL`/`STRIPE_CANCEL_URL` to the
  deployed client's return pages (success URL including
  `{CHECKOUT_SESSION_ID}`).
- Set `IMGBB_API_KEY` if image uploads should work in production; uploads
  degrade gracefully (503/502) without it.
- Verify after deploy: `GET /api/health`, sign-in/JWT flow, service CRUD,
  booking + a real checkout with webhook delivery, and admin transactions.
