# AGENTS.md

SIMBA's NestJS API (`server/`) and React/Vite SPA (`web/`) have independent Bun lockfiles.
Run `bun install --frozen-lockfile` and package scripts inside each package. `requirements.md`
is the tracked PRD checklist, including deferred work; `prd.md` is local-only.

## Local development

1. Root: create `.env` from `.env.example` if missing. Even without a profile, Compose needs
   `GH_IMAGE_NAME`, `JWT_ACCESS_SECRET` and `OO_BASIC_AUTH`. `docker compose up -d` starts PostgreSQL and Mailpit.
2. In `server/`, create `.env` from `.env.example`. Match `DATABASE_URL` to the root
   `POSTGRES_*` settings: the example passwords differ. Boot requires a 32+ character
   `JWT_ACCESS_SECRET`; set both Google OAuth credentials or neither.
   Run `bun run db:migrate`, then `bun run start:dev` (port 3000, Scalar at `/api`).
3. Set `VITE_API_URL=http://localhost:3000` in `web/.env`; its example points to a LAN address.
   On first checkout and after API changes, generate the gitignored `src/lib/api/schema.d.ts`
   from `web/` with the API running:

   ```sh
   npm_config_spec=http://localhost:3000/api-json bun run gen:api
   ```

   The README's `--spec` flag leaves `npm_config_spec` empty under Bun. Start the SPA with
   `bun run dev` (port 5173, strict).

`docker compose --profile deploy up -d` runs the published GHCR API with startup migrations,
Watchtower and the `observe` services (OpenObserve and the OTel collector). Set a valid
`ADMIN_NOTIFICATION_EMAIL` for deploy: Compose passes an empty string otherwise, which fails boot validation.

## Verification

- `server/` CI: `bun run check` (types, lint, formatting), `bun run test`, then `bun run test:e2e`.
  One DB-free unit file: `bun run test src/shared/http/redact.spec.ts`. `bun test` bypasses Vitest.
- One E2E suite from `server/`: `bun run test:e2e test/orders.e2e-spec.ts`. `E2E_DATABASE_URL`
  must name a disposable database (default `fp_manpro_test` on localhost:5432). Setup creates and
  migrates it on a running PostgreSQL instance; suites run serially and truncate tables between tests.
- `web/` has no CI gate. Run `bun run check`, `bun run test` and `bun run build` there.
  One test file: `bun run test src/lib/auth/AdminGate.test.tsx`.

## API, schema and routes

- Use `.js` suffixes on relative and `@/` imports of server TS modules (production runs Node ESM).
  Web uses bundler resolution and `erasableSyntaxOnly` (no TS enums or parameter properties).
- Export new `server/src/platform/database/schema/` tables from its `index.ts` for Drizzle's runtime
  client. In `server/`, `bun run db:generate` writes to `drizzle/`; `bun run db:migrate` applies it.
  Seed with `bun src/platform/database/seed.ts`; the `db:seed` script targets a missing file.
- The API and E2E tests share `server/src/app.setup.ts`. Controllers return DTOs or `PaginatedData`;
  `@ApiDataResponse` and `@ApiPaginatedResponse` document the `{ data, meta }` envelope.
  Web `unwrap()` returns `data.data`; read `meta` separately for pagination. Errors use `{ error }`;
  `StreamableFile` bypasses wrapping. OpenAPI operation IDs are `<Controller>_<method>`.
- Edit routes under `web/src/routes/`; let `bun run dev` in `web/` regenerate the tracked
  `src/routeTree.gen.ts` before checking a route change. `build` typechecks before Vite runs.
  Follow `web/DESIGN.md` for UI conventions and Bahasa Indonesia copy.

## Auth and order rules

- Routes require a JWT unless marked `@Public()`. The API looks up the role by `sub` on each request;
  `@Roles('admin')` includes `super_admin`. Bootstrap the first super admin with the SQL in
  [server/README.md#roles](server/README.md#roles). Use `web/src/lib/auth/refresh.ts` to share
  concurrent refreshes: replaying a refresh token revokes that user's sessions.
- Checkout checks variant stock without reserving it and enforces counter pickup-only (`POST /orders`
  rejects `delivery`; `/delivery-zones` endpoints are removed while the DB table and legacy shipping
  columns remain dormant). Reuse `Idempotency-Key` on retries. Pre-order products (`saleType: 'preorder'`)
  allow unlimited checkout at `stock = 0` during their active window, reject mixed carts with ready-stock
  items, and never consume or restore warehouse stock.
- Payment confirmation deducts ready-stock inventory once, atomically, and issues a unique six-character
  pickup code. Buyers may cancel only `pending_payment` orders; admins may cancel `pending_payment`,
  `paid`, and `processing` orders (paid/processing cancellations atomically restore ready-stock quantities,
  clear `pickupCode`, and preserve `paidAt` and paid receipts for refund auditing; `completed` orders
  cannot be cancelled). `POST /admin/orders/verify-pickup` atomically completes both `paid` and
  `processing` pickup orders with case/whitespace-normalized inputs. `server/test/orders.e2e-spec.ts`
  covers the transitions.
- The 15-minute expiry sweep reads the unpaid window from `SettingsService`; the database overrides
  `UNPAID_ORDER_TTL_HOURS`. Pickup location and hours are admin-editable settings exposed via
  `GET /store/status` and rendered in the footer, checkout, and buyer order details (`useUpdateSettings`
  invalidates `store/status` and `payments/providers`). `GET /admin/orders/report` generates the 3-sheet
  `.xlsx` report (Aptos Narrow, indexed by `orders_status_paid_idx`); the admin UI exposes Excel only.
