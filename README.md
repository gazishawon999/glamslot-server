# GlamSlot Server

<p align="center">
  <strong>REST API for the GlamSlot Salon Appointment Booking Platform</strong>
  <br />
  Authentication, services, appointments, payments, and dashboard management.
</p>

<p align="center">
  <a href="https://glamslot-client-alpha.vercel.app/" target="_blank" rel="noopener noreferrer">Live Website</a> ·
  <a href="https://glamslot-server.onrender.com/api/health" target="_blank" rel="noopener noreferrer">API Health</a>
  <br />
  <a href="https://github.com/gazishawon999/glamslot-client" target="_blank" rel="noopener noreferrer">Client Repository</a> ·
  <a href="https://github.com/gazishawon999/glamslot-server" target="_blank" rel="noopener noreferrer">Server Repository</a>
</p>

---

## Overview

**GlamSlot Server** is the REST API backend of GlamSlot, a modern salon appointment booking platform.

Built with Node.js and Express, it powers the application's authentication, service catalog, appointment booking, user management, dashboards, image uploads, and online payments.

The API uses Better Auth for authentication, MongoDB for data persistence, and Stripe for secure payment processing.

This repository contains only the backend application. The frontend is maintained separately in the `glamslot-client` repository.

## Live Deployment

| Component     | URL                                                                  |
| ------------- | -------------------------------------------------------------------- |
| Frontend      | [GlamSlot Live Website](https://glamslot-client-alpha.vercel.app/)   |
| Backend API   | [GlamSlot API](https://glamslot-server.onrender.com)                 |
| Health Check  | [API Health Status](https://glamslot-server.onrender.com/api/health) |
| Client GitHub | [glamslot-client](https://github.com/gazishawon999/glamslot-client)  |
| Server GitHub | [glamslot-server](https://github.com/gazishawon999/glamslot-server)  |

### Deployment Architecture

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- Authentication: Better Auth
- Payment Gateway: Stripe Checkout
- Image Hosting: ImgBB

## Features

### Authentication & Authorization

- Email and password registration and login.
- Optional Google OAuth integration through Better Auth.
- MongoDB-backed authentication.
- JWT access tokens with official Better Auth JWT plugin and JWKS.
- Role-based authorization for customers and administrators.
- Database re-check of user roles and blocked status on protected requests.
- Blocked-user rejection and session termination through admin controls.

### Service Management

- Public active-service listing.
- Search, category filtering, sorting, and pagination.
- Featured services and category counts.
- Admin service creation, editing, activation, deactivation, and deletion.
- Prevents deletion when active appointments depend on a service.

### Image Upload

- Server-side image upload through ImgBB.
- Image validation for JPEG, PNG, and WebP.
- Configurable upload size limit.
- ImgBB API key remains server-side and is never exposed to the browser.

### Appointment Management

- Service/date-based appointment availability.
- Hourly booking slots from 10:00 AM to 8:00 PM.
- Asia/Dhaka timezone handling.
- Booking horizon of 180 days.
- Duplicate active-slot prevention.
- Customer appointment history, details, and cancellation.
- Admin appointment confirmation and cancellation.
- Service information snapshots stored with each appointment.

### User & Profile Management

- Customer profile retrieval and updates.
- Profile image upload.
- Admin user listing with search and pagination.
- Block and unblock users.
- Blocked-user session termination.

### Dashboards

- Customer booking and payment statistics.
- Admin salon statistics.
- Successful payment transaction counts.
- Dedicated admin transactions API with search and pagination.

### Payment Integration

- Stripe-hosted Checkout.
- Server-side appointment ownership and payment eligibility validation.
- Verified Stripe webhook signatures.
- Payment processing for completed checkout sessions.
- Expired checkout-session handling.
- Idempotent transaction records.
- MongoDB transaction-based payment updates.
- Admin transaction history.

### Security & Validation

- Zod request validation.
- Helmet security headers.
- CORS origin allow-list.
- Express rate limiting.
- Sanitized error responses.
- Protected admin and customer routes.
- Graceful database and server shutdown handling.

## Technology Stack

| Technology   | Version / Purpose                |
| ------------ | -------------------------------- |
| Node.js      | Current LTS recommended          |
| Express      | 5.3.0                            |
| JavaScript   | ES Modules                       |
| MongoDB      | 7.10.1                           |
| Mongoose     | 9.13.6                           |
| Better Auth  | 1.7.30                           |
| JWT / JWKS   | Better Auth JWT plugin and jose  |
| Validation   | Zod 4.6.7                        |
| Payments     | Stripe 23.3.0                    |
| Image Upload | Multer 2.5.0 + ImgBB             |
| Security     | Helmet, CORS, express-rate-limit |
| Logging      | Morgan                           |
| Environment  | dotenv                           |

## Project Structure

```text
glamslot-server/
├── scripts/
│   └── bootstrap-admin.js
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── env.js
│   │   ├── database.js
│   │   ├── auth-database.js
│   │   └── auth.js
│   ├── constants/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── validators/
├── .env.example
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

Before running the server, make sure you have:

- Node.js (current LTS recommended).
- npm.
- MongoDB instance or MongoDB Atlas account.
- Stripe account for payment functionality.
- ImgBB API key for image uploads.
- Google OAuth credentials if Google sign-in is required.

### Installation

Clone the server repository:

```bash
git clone https://github.com/gazishawon999/glamslot-server.git
```

Navigate to the project directory:

```bash
cd glamslot-server
```

Install dependencies:

```bash
npm install
```

Create the environment file:

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure the required values before starting the server.

## Environment Variables

The backend uses environment variables for application configuration, database connections, authentication, OAuth, payments, and image uploads.

All credentials must remain on the server. Never expose these values in frontend code or `NEXT_PUBLIC_` environment variables.

### Complete `.env.example`

Use the following as a starting template. Replace the placeholders with your own credentials and URLs.

```env
# ==========================================
# APPLICATION CONFIGURATION
# ==========================================

NODE_ENV=development
PORT=5000
APP_NAME=GlamSlot API

# Frontend origin (CORS and Better Auth trusted origin)
CLIENT_URL=http://localhost:3000

# Backend base URL
SERVER_URL=http://localhost:5000


# ==========================================
# DATABASE CONFIGURATION
# ==========================================

# Local MongoDB example:
# MONGODB_URI=mongodb://127.0.0.1:27017

# MongoDB Atlas example:
MONGODB_URI=mongodb+srv://<USERNAME>:<PASSWORD>@<CLUSTER>/<DATABASE>?retryWrites=true&w=majority

MONGODB_DB_NAME=glamslot

# Keep false unless your MongoDB deployment supports transactions.
AUTH_DB_TRANSACTIONS=false


# ==========================================
# BETTER AUTH & JWT
# ==========================================

# Generate a strong random secret (at least 32 characters).
BETTER_AUTH_SECRET=<GENERATE_A_SECURE_RANDOM_SECRET>

BETTER_AUTH_URL=http://localhost:5000

# Optional JWT settings
# BETTER_AUTH_JWT_ISSUER=http://localhost:5000
# BETTER_AUTH_JWT_AUDIENCE=http://localhost:5000
BETTER_AUTH_JWT_EXPIRES_IN=15m


# ==========================================
# GOOGLE OAUTH (OPTIONAL)
# ==========================================

# Obtain credentials from Google Cloud Console.
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Local callback example:
GOOGLE_OAUTH_CALLBACK_URL=http://localhost:5000/api/auth/callback/google


# ==========================================
# STRIPE PAYMENTS (OPTIONAL)
# ==========================================

# Use Stripe TEST mode keys for local development.
STRIPE_SECRET_KEY=sk_test_<YOUR_STRIPE_SECRET_KEY>

# Obtain this from Stripe CLI or the Stripe Dashboard webhook.
STRIPE_WEBHOOK_SECRET=whsec_<YOUR_WEBHOOK_SECRET>

STRIPE_CURRENCY=bdt

STRIPE_SUCCESS_URL=http://localhost:3000/payment/success?session_id={CHECKOUT_SESSION_ID}
STRIPE_CANCEL_URL=http://localhost:3000/payment/cancel


# ==========================================
# IMGBB IMAGE UPLOAD (OPTIONAL)
# ==========================================

IMGBB_API_KEY=<YOUR_IMGBB_API_KEY>

IMGBB_UPLOAD_URL=https://api.imgbb.com/1/upload

UPLOAD_MAX_FILE_SIZE_MB=5


# ==========================================
# RATE LIMITING (OPTIONAL)
# ==========================================

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100


# ==========================================
# ADMIN BOOTSTRAP (OPTIONAL)
# ==========================================

# Comma-separated list of existing accounts eligible for admin promotion.
ADMIN_BOOTSTRAP_EMAILS=

# Optional additional protection for the bootstrap CLI.
# ADMIN_BOOTSTRAP_SECRET=<YOUR_BOOTSTRAP_SECRET>
```

### Environment Variable Reference

| Variable                    | Required? | Purpose                                                    |
| --------------------------- | --------- | ---------------------------------------------------------- |
| `NODE_ENV`                  | Yes       | `development`, `test`, or `production`.                    |
| `PORT`                      | Yes       | Server listening port. Render provides this automatically. |
| `APP_NAME`                  | Yes       | Application display name.                                  |
| `CLIENT_URL`                | Yes       | Frontend origin allowed by CORS and Better Auth.           |
| `SERVER_URL`                | Yes       | Backend base URL.                                          |
| `MONGODB_URI`               | Yes       | MongoDB connection string.                                 |
| `MONGODB_DB_NAME`           | Yes       | Database name.                                             |
| `BETTER_AUTH_SECRET`        | Yes       | Authentication signing secret, minimum 32 characters.      |
| `BETTER_AUTH_URL`           | Optional  | Better Auth base URL; defaults to `SERVER_URL`.            |
| `GOOGLE_CLIENT_ID`          | Optional  | Google OAuth client ID.                                    |
| `GOOGLE_CLIENT_SECRET`      | Optional  | Google OAuth client secret.                                |
| `GOOGLE_OAUTH_CALLBACK_URL` | Optional  | Google OAuth callback URL.                                 |
| `STRIPE_SECRET_KEY`         | Optional  | Stripe server-side secret key.                             |
| `STRIPE_WEBHOOK_SECRET`     | Optional  | Stripe webhook signing secret.                             |
| `STRIPE_CURRENCY`           | Optional  | Payment currency; default `bdt`.                           |
| `STRIPE_SUCCESS_URL`        | Optional  | Checkout success return URL.                               |
| `STRIPE_CANCEL_URL`         | Optional  | Checkout cancellation return URL.                          |
| `IMGBB_API_KEY`             | Optional  | ImgBB image hosting API key.                               |
| `IMGBB_UPLOAD_URL`          | Optional  | ImgBB upload endpoint.                                     |
| `UPLOAD_MAX_FILE_SIZE_MB`   | Optional  | Maximum image upload size; default 5 MB.                   |
| `RATE_LIMIT_WINDOW_MS`      | Optional  | Rate-limit window; default 15 minutes.                     |
| `RATE_LIMIT_MAX`            | Optional  | Maximum requests per window; default 100.                  |
| `AUTH_DB_TRANSACTIONS`      | Optional  | Enables Better Auth adapter transactions.                  |
| `ADMIN_BOOTSTRAP_EMAILS`    | Optional  | Existing accounts eligible for admin promotion.            |
| `ADMIN_BOOTSTRAP_SECRET`    | Optional  | Additional bootstrap CLI protection.                       |

**Important:**

- Google OAuth requires both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- Stripe payment functionality requires the appropriate Stripe credentials.
- Image upload requires `IMGBB_API_KEY`.
- MongoDB transaction-dependent payment processing requires a transaction-capable deployment, such as MongoDB Atlas.
- `AUTH_DB_TRANSACTIONS=true` also requires a replica set or sharded cluster.
- For production, use `NODE_ENV=production`.
- Never commit your real `.env` file.

## MongoDB Setup

GlamSlot uses MongoDB for application data and Better Auth authentication records.

You can use MongoDB Atlas or a compatible local MongoDB deployment.

1. Create a MongoDB database.
2. Obtain the connection URI.
3. Configure `MONGODB_URI`.
4. Set `MONGODB_DB_NAME=glamslot`.
5. Ensure your deployment supports transactions for Stripe webhook payment processing.

The server establishes its database connections before accepting requests. If database initialization fails, the server does not start.

## Running the Server

### Development

```bash
npm run dev
```

The development server uses Node's watch mode to restart when source files change.

### Production

```bash
npm start
```

### Available Scripts

| Command                                  | Description                                        |
| ---------------------------------------- | -------------------------------------------------- |
| `npm run dev`                            | Start development server with automatic restart.   |
| `npm start`                              | Start the production server.                       |
| `npm run check`                          | Syntax-check source files.                         |
| `npm run bootstrap:admin -- --email=...` | Promote an existing allow-listed account to admin. |

There is currently no automated test suite. Use `npm run check` and the health endpoint as built-in sanity checks.

### Verify Server Health

After starting the server, visit:

[http://localhost:5000/api/health](http://localhost:5000/api/health)

A successful response includes:

```json
{
  "success": true,
  "message": "GlamSlot API is healthy.",
  "data": {
    "service": "glamslot-server",
    "status": "ok",
    "server": {
      "available": true
    },
    "database": {
      "connected": true,
      "state": "connected"
    }
  }
}
```

## API Overview

All endpoints are mounted under `/api`.

API responses follow the standard response envelope:

```json
{
  "success": true,
  "message": "Request completed successfully.",
  "data": {}
}
```

List endpoints include pagination metadata where applicable.

| API Prefix                | Purpose                              |
| ------------------------- | ------------------------------------ |
| `/api/health`             | API and database health status       |
| `/api/auth/*`             | Better Auth authentication endpoints |
| `/api/auth-test/*`        | JWT and authorization diagnostics    |
| `/api/services`           | Public service catalog               |
| `/api/admin/services`     | Admin service management             |
| `/api/uploads`            | Image upload                         |
| `/api/appointments`       | Customer appointment operations      |
| `/api/admin/appointments` | Admin appointment management         |
| `/api/users`              | Customer profile management          |
| `/api/admin/users`        | Admin user management                |
| `/api/dashboard/*`        | Customer and admin statistics        |
| `/api/payments`           | Stripe checkout and webhook          |
| `/api/admin/transactions` | Admin payment transaction listing    |

### Representative Endpoints

| Method | Endpoint                                    | Description                  |
| ------ | ------------------------------------------- | ---------------------------- |
| GET    | `/api/health`                               | Check API health             |
| GET    | `/api/services`                             | Browse active services       |
| GET    | `/api/services/featured`                    | Get featured services        |
| GET    | `/api/services/categories`                  | Get service categories       |
| POST   | `/api/appointments`                         | Create appointment           |
| GET    | `/api/appointments/my`                      | Get customer's appointments  |
| GET    | `/api/appointments/slots`                   | Get available slots          |
| POST   | `/api/payments/create-checkout-session`     | Create Stripe checkout       |
| GET    | `/api/payments/checkout-session/:sessionId` | Verify checkout session      |
| POST   | `/api/payments/webhook`                     | Receive Stripe webhook       |
| GET    | `/api/admin/transactions`                   | List successful transactions |

Protected endpoints require valid authentication and the appropriate user role.

## Appointment Booking Rules

- Timezone: `Asia/Dhaka`.
- Booking horizon: 180 days.
- Available hours: 10:00 AM to 8:00 PM.
- Hourly appointment slots.
- New appointments default to `pending`.
- New payments default to `unpaid`.
- Customers can cancel their own eligible pending appointments.
- Administrators can confirm or cancel eligible appointments.
- Duplicate active appointment slots are prevented through a database unique partial index.
- Payment is allowed only for confirmed, unpaid appointments.

## Authentication & Authorization

Better Auth manages registration, login, sessions, and Google OAuth.

The official Better Auth JWT plugin issues access tokens with JWKS support.

Protected API requests:

1. Verify the JWT.
2. Retrieve the current user record from the database.
3. Check the user's current role.
4. Check blocked-account status.
5. Apply route-specific authorization.

User roles and blocked status are server-controlled and cannot be assigned through public registration.

### Admin Account Setup

Admin promotion is performed through a maintainer-only CLI command, not public registration.

1. Register an account normally.
2. Add the account email to `ADMIN_BOOTSTRAP_EMAILS`.
3. Run:

```bash
npm run bootstrap:admin -- --email=your-email@example.com
```

If `ADMIN_BOOTSTRAP_SECRET` is configured, also supply the matching `--secret` argument.

The CLI promotes an existing allow-listed account. It does not create new accounts.

## Stripe Payment Integration

GlamSlot uses Stripe-hosted Checkout.

### Payment Flow

1. A customer books an appointment.
2. An administrator confirms the appointment.
3. The customer selects Pay Now.
4. The backend validates appointment ownership and payment eligibility.
5. The backend creates a Stripe Checkout Session.
6. Stripe processes the payment.
7. Stripe sends a signed webhook event.
8. The backend verifies the event and updates the appointment and transaction records.
9. The frontend verifies the payment status after returning from Checkout.

### Webhook Configuration

Register the following endpoint in Stripe:

```text
https://glamslot-server.onrender.com/api/payments/webhook
```

The implemented webhook events are:

- `checkout.session.completed`
- `checkout.session.expired`

Webhook signature verification is required before payment updates are processed.

For local testing, Stripe CLI can forward webhook events:

```bash
stripe listen --events checkout.session.completed,checkout.session.expired --forward-to http://localhost:5000/api/payments/webhook
```

Use the webhook signing secret printed by Stripe CLI in your local `.env`.

## Image Upload

The backend handles image uploads through ImgBB.

Upload flow:

1. Frontend sends an image to the backend.
2. Multer receives the uploaded file.
3. The backend validates file type and size.
4. The backend forwards the file to ImgBB.
5. The hosted image URL is returned to the frontend.

Supported formats:

- JPEG
- PNG
- WebP

Default maximum file size: 5 MB.

The ImgBB API key is never sent to the browser.

## Deployment

The GlamSlot backend is deployed on **Render**.

**Production notes:**

- Render provides the `PORT` environment variable automatically. Do not manually override it unless you have a specific reason.
- Use a strong Better Auth secret of at least 32 characters.
- Use MongoDB Atlas or another transaction-capable MongoDB deployment.
- Keep Stripe keys in the appropriate mode. Test keys should be used for testing; live keys require a properly configured live webhook.
- Register the Google OAuth callback URI exactly as configured.
- Set `ADMIN_BOOTSTRAP_EMAILS` if you need to promote an existing account through the bootstrap CLI.
- Do not expose any backend secrets in Vercel.

### Deployment Verification

After deployment, verify:

- `/api/health` returns a healthy response.
- MongoDB is connected.
- Authentication and JWT verification work.
- Services load from the API.
- Appointment creation and management work.
- Stripe checkout and webhook processing work.
- Admin transaction listing works.

## Security & Operational Notes

- Helmet security headers are enabled.
- CORS uses the configured frontend origin.
- Rate limiting protects API routes.
- Stripe webhook requests are signature-verified.
- Request bodies are validated with Zod.
- Error responses avoid exposing internal stack traces.
- Sensitive credentials remain server-side.
- Database connections are established before the server starts accepting requests.
- Graceful shutdown handles server and database connections.

These safeguards improve the application's security but do not guarantee absolute protection.

## Troubleshooting

| Problem                   | Possible Solution                                                      |
| ------------------------- | ---------------------------------------------------------------------- |
| Server fails to start     | Check required environment variables and MongoDB connectivity.         |
| MongoDB connection fails  | Verify URI, credentials, Atlas network access, and database name.      |
| Authentication fails      | Check Better Auth URL, secret, frontend origin, and JWT configuration. |
| Google login fails        | Verify both Google OAuth credentials and the registered callback URI.  |
| Image upload returns 503  | Check whether `IMGBB_API_KEY` is configured.                           |
| Image upload returns 502  | Check ImgBB availability and upload configuration.                     |
| Stripe webhook fails      | Verify the webhook signing secret and raw-body handling.               |
| Payment transaction fails | Ensure MongoDB supports transactions.                                  |
| CORS errors               | Verify `CLIENT_URL` exactly matches the frontend origin.               |
| Port conflict locally     | Change `PORT` and update the related URLs.                             |

## Related Repository

The frontend application is maintained separately.

**[GlamSlot Client Repository](https://github.com/gazishawon999/glamslot-client)**

## License

This project was developed as an academic assignment. All rights and usage are subject to the original project and assignment requirements.
