# Canteen Portal — Progress

**Branch:** `main` (latest pushed commit: `e3fc1f5`)  
**Current stage:** Phase 4 complete — ready to start Phase 5 when approved

## What Is Done

### Phase 1 — Setup and Login (`8101598`)
- Repo config: `AGENTS.md`, `.gitignore`, `.env.example` (connected to MongoDB Atlas via local `.env`).
- Backend (`server/`, ES modules): Express 5, Mongoose 9, Zod 4, bcrypt, JWT in `httpOnly` `SameSite=Lax` cookie, Helmet, CORS, rate limiting, standard `{ error: { code, message, details } }` handler.
- Auth API: `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
- Frontend (`client/`, React 19, Vite 8, React Router 7, Axios, Tailwind CSS 4): `AuthContext`, Vite `/api` proxy, `LoginPage`, `RegisterPage`, `RequireAuth` & `GuestOnly` route guards, mobile-first `Layout`, `NotFoundPage`.
- Verified: 9/9 API tests passing, `vite build` passing, 360px and desktop browser checks passed.

### Phase 2 — Vendor Side (`8f99970`)
- Models with indexes: `Canteen`, `Vendor` (unique `ownerId`, indexed `canteenId`), `MenuItem` (indexed `vendorId`, integer paise price).
- Seed script (`server/seed/seed.js`): idempotent, already run twice cleanly on MongoDB Atlas (3 canteens, 4 vendors, 32 menu items, 4 vendor owner accounts, 1 demo consumer).
- API: `GET /api/canteens`, `GET /api/vendor/profile`, `PUT /api/vendor/profile`, `GET/POST/PATCH/DELETE /api/vendor/items` with Zod validation and strict role + ownership checks.
- Express 5 fix in `server/src/middleware/validate.js` for read-only `req.query` (`req.validatedQuery`).
- Vendor UI: `ShopProfilePage`, `MenuManagerPage` (add/edit form, delete confirmation modal, sold-out switch), `OrdersBoardPage` placeholder with links, `RequireVendorShop` onboarding redirect.
- Shared UI components: `VegMarker`, `ShopStatusBadge`, `EmptyState`, `ErrorBanner`, `ConfirmModal`, money helpers (`formatPaise`, `paiseToRupeesInput`, `rupeesInputToPaise`).
- Polish: inline SVG favicon in `client/index.html` and active style on the header `Register` button.
- Verified: **16/16** API tests passing, `vite build` passing, Browser Step 1 passed at 360px (active `Register` button style, zero `/favicon.ico` 404).

## What Is Left

### Finish Phase 2
- [x] Manual UI check of vendor screens on **desktop** and **360px** mobile (all passed, no fixes needed).
- [x] Re-run `server` tests (16/16 passed) and `client` `vite build` (passed in 2.36s).
- [x] Approve and commit `PROGRESS.md`.

### Phase 3 — Browsing and Cart (Complete)
- Public API: `GET /api/vendors?canteen=id` and `GET /api/vendors/:id/menu` (Zod-validated, hides `ownerId`).
- Client API helper: `client/src/api/browseApi.js`.
- `CartContext` (`client/src/context/CartContext.jsx`): `localStorage` persistence, one-vendor-per-cart enforcement, qty clamped `1–20`, cleared on logout/account switch (safe during page refresh while auth loads).
- Consumer screens:
  - `HomePage`: canteens grouped with vendors, canteen filter chips, `Open`/`Closed` badges, loading/empty/error states.
  - `VendorMenuPage`: dish search, category dropdown, Veg-only toggle, sold-out & closed-shop states, inline qty steppers, sticky cart summary bar, vendor-switch confirmation modal.
  - `CartPage`: qty steppers (`1–20`), remove item, clear cart modal, pay-at-pickup (cash/UPI) note, server-side total note, disabled Phase 4 checkout placeholder.
  - `MyOrdersPage`: placeholder for `/orders`.
- Navigation: `Cart` link with item-count badge in desktop and mobile nav (`Layout.jsx`).
- Verified: **21/21** API tests passing (`tests/browse.test.js`, `tests/auth.test.js`, `tests/vendor.test.js`), `vite build` passing (996ms).
- [x] Manual UI check of consumer browsing, filters, and cart on **desktop** and **360px** mobile (all passed).
- [x] Commit and push Phase 3 (awaiting approval to start Phase 4).

### Phase 4 — Orders (Complete)
- `server/src/config/orderStatus.js`: single source of truth for allowed status transitions and roles.
- `server/src/models/Order.js`: unique compound index `{ consumerId: 1, requestId: 1 }`, indexed `consumerId` & `vendorId`, snapshotted `name` and integer paise `price`, server-calculated `total`.
- `server/src/validators/orderValidators.js`, `server/src/controllers/orderController.js`, `server/src/routes/orderRoutes.js`, plus `GET /api/vendor/orders` in `vendorRoutes.js`.
  - Rejects closed shops (`409`), sold-out items (`409`), deleted items (`400`), mixed vendors (`400`), duplicate `itemId`s / bad qty `1–20` (`400`).
  - Idempotent `requestId` (handles sequential retries and simultaneous `11000` race).
  - Atomic `findOneAndUpdate` status updates matching allowed source statuses + ownership so cancel and accept cannot both succeed.
  - Strict role and ownership checks for consumers and vendors.
- Client: `client/src/api/orderApi.js`, `OrderStatusBadge` in `StatusBadge.jsx`, wired `CartPage` checkout (in-flight disable + stable `requestId` per cart contents), `MyOrdersPage` (active + history, Cancel only while `placed`, 10s polling with teardown), `OrdersBoardPage` (active + history, only valid vendor action buttons, 10s polling with teardown).
- Verified: **28/28** API tests passing (`tests/orders.test.js`, `tests/vendor.test.js`, `tests/auth.test.js`, `tests/browse.test.js`), `vite build` passing (2.04s).
- [x] Manual UI check of order placement, cancel, vendor transitions, and 10s polling on **desktop** and **360px** mobile (all passed).
- [x] Commit and push Phase 4 (awaiting approval to start Phase 5).

### Phase 5 — Polish and Tests
- Audit loading, empty, and error states, labels, keyboard access, contrast, and 360px layout across all screens.
- Cover remaining test checklist items (rate limit `429`, concurrent cancel vs accept).
- Full test suite, `vite build`, and end-to-end verification.

### Phase 6 — Docker and Release
- `server/Dockerfile`, `client/Dockerfile`, `client/nginx.conf`, `docker-compose.yml`.
- Docs: `README.md`, `docs/design.md` (Mermaid diagrams), `docs/decisions.md`.
- Verify `docker compose up --build` in **GitHub Codespaces** (skipping local Docker Desktop).
