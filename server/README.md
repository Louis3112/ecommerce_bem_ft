# FT UNESA Store API

Backend for the FT UNESA merchandise e-commerce. NestJS 12 on Express, PostgreSQL
through Drizzle ORM, Scalar for the API reference.

## Requirements

- [Bun](https://bun.com/) for install and scripts
- Docker, for the PostgreSQL container

## First run

```bash
# 1. Start PostgreSQL. The compose file sits one level up, at the repo root.
cd ..
docker compose up -d

# 2. Back in server/
cd server
cp .env.example .env
bun install
bun run db:migrate
bun run start:dev
```

- API: http://localhost:3000
- API reference (Scalar): http://localhost:3000/api
- OpenAPI JSON: http://localhost:3000/api-json

Stop the database with `docker compose down`, or `docker compose down -v` to also
throw away its data.

## Environment

| Variable                   | Required | Default                                      | Notes                                                                 |
| -------------------------- | -------- | -------------------------------------------- | --------------------------------------------------------------------- |
| `DATABASE_URL`             | yes      | none                                         | `postgres://user:password@host:port/database`                         |
| `JWT_ACCESS_SECRET`        | yes      | none                                         | Signs access tokens, at least 32 characters                           |
| `PORT`                     | no       | `3000`                                       | HTTP port                                                             |
| `NODE_ENV`                 | no       | `development`                                | `development`, `test` or `production`                                 |
| `CORS_ORIGINS`             | no       | `http://localhost:5173`                      | Comma separated browser origins, empty disables CORS                  |
| `STORAGE_DRIVER`           | no       | `local`                                      | Where uploads go. Only `local` exists; object storage is a new driver |
| `STORAGE_LOCAL_DIR`        | no       | `./uploads`                                  | Directory for the local driver, served from `/uploads`                |
| `STORAGE_PUBLIC_URL`       | no       | `http://localhost:3000/uploads`              | Base URL stored in image rows, set it to your public host             |
| `SMTP_HOST`                | no       | none                                         | Without it no mail is sent and each message is logged instead         |
| `SMTP_PORT`                | no       | `1025`                                       | Mailpit locally, 587 or 465 for a real server                         |
| `SMTP_SECURE`              | no       | `false`                                      | True for implicit TLS, which port 465 needs                           |
| `MAIL_FROM`                | no       | `FT UNESA Store <no-reply@localhost>`        | Sender on every message                                               |
| `ADMIN_NOTIFICATION_EMAIL` | no       | none                                         | Where the store is told about a new order                             |
| `JWT_ACCESS_TTL`           | no       | `15m`                                        | Access token lifetime, `15m`, `2h` or `7d`                            |
| `JWT_REFRESH_TTL_DAYS`     | no       | `30`                                         | Refresh token lifetime in days                                        |
| `GOOGLE_CLIENT_ID`         | no       | none                                         | Google login is registered only when id and secret are set both       |
| `GOOGLE_CLIENT_SECRET`     | no       | none                                         | Must be set together with the id, or boot fails                       |
| `GOOGLE_CALLBACK_URL`      | no       | `http://localhost:3000/auth/google/callback` | Must match the Google console entry                                   |

Rotating `JWT_ACCESS_SECRET` logs everyone out. Only declared variables reach
`ConfigService`; shell wins over `.env`.

## Orders and payment

Endpoints, methods and shapes live in the reference (`/api`); what follows is
what the reference cannot say. No guest checkout; checkout needs a verified email
and `Idempotency-Key` makes retries return the first order.

### Stock

Placing an order does not reduce stock. Confirming payment does, guarded by
`stock >= quantity` per line; a short line fails the whole confirmation and names
the SKUs. Cancelling a paid order returns stock, cancelling an unpaid one returns
nothing. Walk: `pending_payment` to `paid` to `processing` to `completed`, plus
`cancelled` except from `completed`.

### Receipts, nudges, pickup codes

The buyer uploads a transfer photo while unpaid (`receiptUrl` on the order);
re-uploads replace, bytes stored raw. A 15-minute sweep cancels unpaid orders past
the admin window and mails the buyer; one reminder goes out 2h before, skipped when
a receipt exists. Confirming a pickup order mints a 6-character `pickupCode` for
counter handover; delivery orders get none.

### Late payment on an expired order

The sweep cancels an unpaid order once its window closes, so a payment that lands
afterwards is refused by the webhook (409): nothing reopens the order and no refund
runs automatically. That money is refunded by hand, outside the system — BR-21 in
`prd.md`, a policy that may change later.

### Numbers and snapshots

Order numbers are `INV-YYYYMM-####` from a sequence (gaps possible). Items, zone
name and fee are snapshotted at checkout; later repricing never rewrites an order.

### Manual payment

Set `PAYMENT_BANK_NAME`, `PAYMENT_ACCOUNT_NUMBER` and `PAYMENT_ACCOUNT_NAME` and an
unpaid manual order carries them as `paymentInstructions`; unset and the field is `null`.

## Deployment

```bash
docker compose --profile deploy up -d --build   # api, postgres, mailpit
bun run db:migrate                              # from server/, migrations run from the repo
```

`docker compose up -d` starts only postgres and mailpit; `--profile deploy` adds the API.

## Auth

Email and password plus Google, on one account, with bearer JWTs and rotatable refresh
tokens.

Access token carries only `sub`; account and role re-read per request. Refresh tokens
are single use and hashed; replay revokes every session. Login failures share one 401;
checkout needs a verified email, Google accounts skip verification. Routes are
protected by default (`@Public()` opens, `@Roles()` restricts); auth routes are
throttled.

### Roles

`customer`, `admin` and `super_admin`. A `super_admin` satisfies every `@Roles('admin')`
route; `@Roles('super_admin')` is exact. Only a super admin may change a role or delete
an account. A super-admin account itself cannot be reassigned, disabled, enabled or
deleted through the API.

There is no seed, environment variable or endpoint that mints the first super admin.
Promote an existing account by hand, then have it sign in again or just use its current
token, since the role is re-read on every request:

```bash
# -U/-d follow POSTGRES_USER/POSTGRES_DB from the compose file, defaulting to fp_manpro.
docker compose exec postgres psql \
  -U "${POSTGRES_USER:-fp_manpro}" -d "${POSTGRES_DB:-fp_manpro}" \
  -c "UPDATE users SET role = 'super_admin' WHERE email = 'you@example.com';"
```
