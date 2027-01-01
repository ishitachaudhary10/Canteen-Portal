# Canteen Portal — Progress

**Branch:** `main` (latest commit: `8f99970`, pushed to `origin/main`)  
**Current stage:** Phase 2 verified — awaiting commit approval (do not start Phase 3 until approved)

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

### Phase 3 — Browsing and Cart
- `GET /api/vendors?canteen=id` and `GET /api/vendors/:id/menu`.
- `CartContext` (`localStorage` persistence, one vendor per cart with clear-confirmation prompt, cleared on logout).
- Consumer screens: `Home`, `VendorMenu` (search, category, veg filters), `Cart`.
- Phase 3 API tests and UI verification.

### Phase 4 — Orders
- `Order` model (unique `consumerId + requestId`, indexed `consumerId` & `vendorId`) and `server/src/config/orderStatus.js`.
- `POST /api/orders` (DB price lookup, server-side total, closed/sold-out/cross-vendor/qty checks, idempotent `requestId`).
- `GET /api/orders/mine`, `GET /api/vendor/orders`, atomic `PATCH /api/orders/:id/status`.
- `MyOrders` and `OrdersBoard` with 10-second polling (clean teardown on unmount).
- Full Phase 4 API tests and UI verification.

### Phase 5 — Polish and Tests
- Audit loading, empty, and error states, labels, keyboard access, contrast, and 360px layout across all screens.
- Cover remaining test checklist items (rate limit `429`, concurrent cancel vs accept).
- Full test suite, `vite build`, and end-to-end verification.

### Phase 6 — Docker and Release
- `server/Dockerfile`, `client/Dockerfile`, `client/nginx.conf`, `docker-compose.yml`.
- Docs: `README.md`, `docs/design.md` (Mermaid diagrams), `docs/decisions.md`.
- Verify `docker compose up --build` in **GitHub Codespaces** (skipping local Docker Desktop).
