# Rare & Real — premium skincare commerce

A complete luxury skincare storefront, customer account experience, checkout, and independent enterprise administration workspace. The project pairs a highly polished, responsive React experience with a secure Express/PostgreSQL commerce API and real-time Socket.IO events.

## Experiences included

### Storefront

- Immersive, parallax botanical campaign and editorial storytelling
- Search overlay, categories, advanced collection filtering and sorting
- Product comparison and authentication-gated wishlist
- Product launch pages with image gallery, simulated 360° viewing, formula notes, reviews, FAQs, clinical proof and frequently-bought-together bundles
- Persistent, authentication-gated cart with quantity controls, shipping threshold, gift support and coupon UI
- Three-stage checkout: saved addresses and delivery, Razorpay-ready UPI/card/net-banking/wallet payment, review and animated confirmation
- Guided six-question skin consultation with personalised recommendations
- Responsive WCAG-minded interaction patterns, reduced-motion support, keyboard-focusable controls, semantic landmarks, lazy-loaded imagery and route-level code splitting

### Customer account

- Authentication modal with registration, login, remember-me, password recovery, Google/Apple entry points and verification-ready UI
- Profile and security settings
- Order history, detailed live tracking timeline and invoice actions
- Saved addresses and tokenised payment method presentation
- Wishlist, recently viewed products, notification preferences
- Future-ready loyalty and skin-profile modules

### Administration (`/admin`)

- Deliberately separate visual system and session boundary
- Live revenue, order, customer and conversion KPIs
- Interactive revenue/category/order charts
- Order pipeline and instant status updates
- Product catalogue with add/edit drawer, archive and duplicate actions
- Inventory health, low-stock thresholds and live sync controls
- CMS workspace for homepage, campaigns, journals and ingredient library
- Real-time order notification centre and delivery-channel configuration
- Responsive desktop/mobile operations UI

### Backend (`server/`)

- PostgreSQL schema for users, rotating sessions, products, inventory, carts, wishlists, orders, order events, reviews, notifications, CMS and immutable audit trails
- Short-lived JWT access sessions plus rotating, revocable refresh tokens in `HttpOnly`, `Secure`, `SameSite=Strict` cookies
- CSRF double-submit protection, Helmet headers, strict CORS, request-size limits and rate limiting
- Password hashing with bcrypt cost 12; generic account-recovery responses and login lockout
- Zod validation and parameterised SQL throughout
- Atomic order/inventory transactions with row locking and low/out-of-stock transitions
- Role-based access for customer, support, catalogue, fulfilment, admin and super-admin roles
- Signed Razorpay order creation and timing-safe payment signature verification
- Socket.IO rooms for per-customer order updates and immediate admin order/payment notifications
- Structured request IDs, sanitised server errors and before/after audit events

## Run the storefront

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

The visual preview uses a clearly isolated local demo adapter by default so every interaction can be evaluated without external services. Any valid email and a password of six or more characters opens the customer experience. State is scoped to browser storage and cleared at logout. The production API adapter is in `src/services/api.ts`; set `VITE_DEMO_MODE=false` and `VITE_API_URL` when connecting a deployed API.

Admin preview: open `/admin`. The prefilled demo credentials can be submitted to enter the separate operations workspace. A real deployment authenticates admin users through the API RBAC session, not these preview values.

## Run the production API locally

1. Create a PostgreSQL database.
2. Copy the environment template and replace all secrets:

```bash
cp .env.example .env
psql "$DATABASE_URL" -f server/migrations/001_initial.sql
psql "$DATABASE_URL" -f server/migrations/002_seed_catalogue.sql
npm run server
```

The API listens on `http://localhost:4000`; `GET /api/health` reports database and real-time health. Before login/register POSTs, clients request `GET /api/csrf` and send its token in `x-csrf-token`. The included API client handles CSRF and one-time access-token refresh automatically.

## Payment setup

Create Razorpay test credentials and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. The server creates the provider order from its own trusted order total and verifies the final HMAC signature before marking payment successful. Never accept totals or payment status from a client. Configure Razorpay webhooks at the infrastructure edge for delayed/captured/refunded event reconciliation before going live.

## Notification adapters

Real-time in-app events are operational through Socket.IO. `SMTP_URL`, `EMAIL_FROM` and `WHATSAPP_WEBHOOK_URL` are reserved for transactional adapters. In production, connect these events to a durable job queue (for example BullMQ/SQS) so email, SMS and WhatsApp delivery is retried independently of checkout.

## Quality commands

```bash
npm run build      # strict TypeScript + optimised production bundle
npm test           # catalogue invariants
npm run preview    # inspect the production build
```

## Deployment notes

- Serve the Vite build from an edge CDN with immutable cache headers for fingerprinted assets.
- Run the API behind TLS and a reverse proxy with WebSocket upgrade support.
- Use a managed PostgreSQL instance with point-in-time recovery and a least-privilege application role.
- Store secrets in the deployment platform secret manager—not in `.env` files committed to Git.
- Run SQL migrations as a release task before rolling API instances.
- Put uploaded media behind signed upload URLs, malware scanning and image transcoding. The admin UI deliberately does not send raw files through the API process.
- Connect transactional notifications to a durable queue and monitor dead letters.
- Add provider webhook reconciliation, tax service and address validation credentials for the intended countries before accepting live payments.
- Keep `NODE_ENV=production`; the server refuses development JWT secrets in production.

## Project structure

```text
public/images/              Original campaign and product assets
src/components/             Shared storefront shell, cards, overlays and auth
src/context/                Demo state boundary with purchasing access rules
src/data/                   Typed catalogue and invariant tests
src/pages/                  Lazy-loaded storefront, account, checkout and admin
src/services/api.ts         Production CSRF/session-aware API client
server/index.ts             Secure API, payments, RBAC and real-time events
server/migrations/          PostgreSQL schema and starter catalogue
```
