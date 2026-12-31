jo fronend rehta wo backend intergrate hony k bd # W-Style Frontend and Backend Integration Handoff

This document is the implementation map for continuing W-Style with Claude or another engineer. It describes what is connected today, what is a prototype, how the frontend expects APIs to behave, and what must be verified before launch. It is not a claim that every feature is production-ready or that security risk is zero.

For a staged, copy-paste implementation prompt, use [`CLAUDE_BACKEND_MASTER_PROMPT.md`](./CLAUDE_BACKEND_MASTER_PROMPT.md).

## 1. Quick status

W-Style is a responsive Pakistani menswear storefront and admin/customer portal built with Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, PostgreSQL, `pg`, and Zod. The live application uses parameterized SQL through `lib/db.ts`; the checked-in Prisma 8 contract is not the active application query layer.

The storefront already has real database-backed catalog, COD checkout, stock decrement, user sessions, customer order history, and some admin operations. Product/category edits and uploads are wired to protected admin APIs. Several dashboard modules are intentionally sample UI, and some persisted admin settings are not yet applied to customer checkout or storefront display.

Do not label the full product “100% complete,” “fully secure,” or “production-ready.” In particular:

- Promotion/coupon records and shipping settings can be managed, but are not yet authoritative in customer pricing or COD checkout.
- Reviews, revenue reporting, moderation, runway CMS, and audit history are not backed by persistent features.
- Customer addresses and style preferences are local preview state; saved items/outfits are browser-local.
- Catalog/order refresh is 15-second polling, not push/WebSocket synchronization.
- Real admin-authenticated edits/uploads and the mail-provider flow still need environment-backed end-to-end testing.
- Public guest tracking now verifies the checkout phone as well as the order number. This reduces order-number enumeration risk but is not OTP verification; add durable rate limiting and consider OTP before launch.

## 2. Source-of-truth architecture

### Rendering and data

- `app/` contains App Router pages and API Route Handlers. Next.js 16 behavior differs from older examples; consult the installed docs in `node_modules/next/dist/docs/` before Next.js changes.
- Storefront server pages and API handlers query PostgreSQL through `lib/db.ts` and `pg`. SQL values must remain parameterized.
- Zod request schemas live in `lib/schemas/` and `lib/admin-product-schema.ts`.
- `src/prisma/contract.prisma` contains capability declarations but no application models. Do not silently convert app queries to Prisma. For any Prisma change, follow `.agents/skills/prisma-8/` and its matching references.
- Product and order identifiers are PostgreSQL integer IDs. Store price values as integer PKR; do not use browser-calculated totals as authoritative.
- Routes use `{ ok: true, ... }` on success and `{ ok: false, error: "..." }` for errors; preserve this response convention unless a consumer is migrated with it.

### Customer flow

1. Home/catalog/collection pages read active products and categories.
2. The browser cart (`ws_cart_v1`) stores variant IDs and display snapshots; all of it is untrusted.
3. `POST /api/orders` validates checkout fields, locks each variant row, checks product activity and current stock, calculates prices from PostgreSQL, decrements stock, and inserts the order/items in a transaction.
4. Checkout is COD only. The server currently uses hard-coded free shipping at PKR 6,000 and a PKR 250 fee; it does not yet read admin shipping configuration or apply promotions/coupons.
5. Signed-in customers see orders filtered by their session user ID. Guest tracking requires an order number plus the exact phone entered at checkout.

### Admin access and demo isolation

- `/admin` requires a server session with `role === "admin"`. Each admin API must repeat server-side authorization; hiding a UI control is not authorization.
- Signup creates customers, not admins. Provision the first admin out of band using a reviewed, access-controlled process; never add an admin signup option or trust a client-supplied role.
- `/admin-preview` is a separate fictional-data experience. Keep its APIs, content, and actions isolated from live customer, category, product, order, and upload data.
- The shared header skips session/shipping API requests on direct preview loads, hides the live cart action, and the category bar does not fetch live categories on `/admin-preview`.
- Session cookie: `ws_session`, HttpOnly, SameSite=Lax, Secure in production, seven-day expiry. The database stores a hash of a random session token.

## 3. User-facing routes and current behavior

| Route | Current behavior |
|---|---|
| `/` | Editorial storefront, database-backed category tiles and featured catalog data |
| `/products`, `/collections/[slug]` | Search/filter/sort catalog |
| `/products/[slug]` | Product images, details, variants, stock-aware add-to-cart |
| `/checkout` | COD checkout; server recalculates product prices and stock |
| `/track-order` | Guest lookup by order number plus checkout phone |
| `/signup`, `/login`, `/forgot-password` | Account flows; registration has email OTP UI/API and requires migration/mail configuration |
| `/dashboard` | Signed-in user's order history; saved/style/address features have mixed persistence |
| `/runway`, `/outfit-builder` | Styling experiences; sample looks/metadata are not a persistent content CMS |
| `/admin` | Protected live admin portal and persisted settings/catalog operations |
| `/admin-preview` | Public, fictional-data-only demo; no live writes |

Category navigation and relevant server-rendered views refresh roughly every 15 seconds while the tab is visible. This is near-real-time polling, not instantaneous synchronization. If moving to SSE/WebSockets later, retain the current database/session authorization rules and server-side refresh fallback.

## 4. API contract map

All payloads must be validated on the server. Keep database credentials and Cloudinary secrets server-only.

### Catalog and order APIs

| Endpoint | Auth | Current purpose / important rules |
|---|---|---|
| `GET /api/categories` | Public | Public category navigation and collection tile data |
| `GET /api/products` | Public | Active catalog search/filter/sort |
| `GET /api/products/[slug]` | Public | Active product with its images and variants |
| `GET /api/orders` | Signed-in | Returns only orders where `orders.user_id` matches the current session |
| `POST /api/orders` | Guest or signed-in | Creates COD order. Accepts delivery fields plus `{ items: [{ variant_id, quantity }] }`; ignores client price/stock totals and performs the authoritative calculation/stock decrement in a transaction |
| `GET /api/orders/[orderNumber]` | Signed-in owner | Returns order details/items only when the session owns that order; response is private/no-store |
| `POST /api/orders/[orderNumber]` | Public read-only lookup | JSON body `{ "phone": "..." }`; compares normalized digits against the stored checkout phone. Unknown order and mismatched phone share the same not-found response. Phone is not returned. |
| `POST /api/newsletter` | Public | Validates and stores a newsletter email |

Do not move phone verification into a URL/query string: URLs are commonly retained in browser history, access logs, and analytics. Add durable IP/device rate limiting and abuse monitoring for guest lookup. Stronger assurance requires an OTP or another verified contact channel.

### Admin APIs

All endpoints below require a current session and `admin` role on the server.

| Endpoint | Methods | Current purpose |
|---|---|---|
| `/api/admin/products` | `GET`, `POST`, `PATCH` | List, create products, and update stock |
| `/api/admin/products/[id]` | `PUT` | Transactional full product/image/variant update. Submitted existing variant IDs must belong to that product. Omitted variants are deleted; order item snapshots remain, and the schema uses `ON DELETE SET NULL` for the optional variant relation. |
| `/api/admin/products/uploads` | `POST` | Product/category image upload to separate Cloudinary folders; server checks role, declared MIME, file signature, and 8 MB file size |
| `/api/admin/categories` | `GET`, `POST` | List/create categories; category slug max is 80 characters (matching the base SQL schema) |
| `/api/admin/orders` | `GET`, `PATCH` | List orders and update order status |
| `/api/admin/users` | `GET`, `PATCH` | List up to 200 users and change customer/admin roles; no suspension/flag/note workflow or audit event is implemented |
| `/api/admin/promotions` | `GET`, `POST`, `PATCH`, `DELETE` | Persist promotion configuration |
| `/api/admin/coupons` | `GET`, `POST`, `PATCH`, `DELETE` | Persist coupon configuration/redemption summaries |
| `/api/admin/shipping` | `GET`, `PATCH` | Persist shipping settings; checkout does not yet consume them |
| `/api/admin/storefront-promo` | `GET`, `PATCH` | Persist announcement/home-campaign settings; public display/date gating is not fully integrated |

Product image payloads accept only same-origin `/images/...` paths or HTTPS `res.cloudinary.com` URLs. The uploader relies on Cloudinary environment variables. Infrastructure must also enforce an upload request-body limit because multipart parsing can allocate request data before the application checks the parsed file size.

### Authentication APIs

The current auth surface includes `/api/auth/signup`, `/login`, `/logout`, `/me`, `/forgot-password`, `/verify-otp`, `/verify-registration`, and `/resend-registration-otp`. Registration and password recovery are separate OTP flows. Check `lib/auth.ts`, `lib/auth-otp.ts`, and the corresponding route handlers before changing token, cookie, attempt, or resend semantics. The registration migration and production email provider are prerequisites for end-to-end validation.

## 5. Data and migration map

- `db/schema.sql`: categories, products, product images, variants, orders, order items, newsletter subscribers.
- `db/auth_schema.sql`: users, sessions, and optional order ownership.
- `db/migrations/001_registration_otp.sql`: pending registration/email verification state.
- `db/migrations/001_promotion_shipping_system.sql`: promotions, coupons/redemptions, shipping/storefront configuration, order discount snapshots.
- `db/seed.sql`: sample catalog and local `/images/` assets.
- Order item snapshots (`title_snapshot`, `sku_snapshot`, size/color, quantity, unit price) are intentional history. Do not reconstruct historical order contents from current products.
- The database's actual state may differ from checked-in SQL. Inspect the target database/migration history before changes; back up appropriately. Never reset/drop a database to fix a migration.
- Use migrations for schema changes. `DATABASE_URL` must point to the intended development/test/staging/production environment; do not print or paste the value into chat or source.

## 6. Live persistence versus prototype UI

| Capability | Current state | Backend work still needed |
|---|---|---|
| Catalog/product CRUD, variants, stock | Live PostgreSQL APIs; admin-gated | Verify admin write/upload end-to-end; add audit trail and concurrency tests |
| Category creation and cover image | Live admin API; public feed updates on polling | Verify Cloudinary and real production DB; consider draft/publish lifecycle |
| COD checkout and orders | Live transactional path | Consume shipping settings/promotions/coupons server-side; add cancellation/refund policy and abuse controls |
| Order tracking | Live, guest requires order number + checkout phone | Durable rate limits; OTP/verified contact for higher assurance |
| Admin order list/status | Live admin API | Audit status transitions and define allowed state machine |
| Admin role list/change | Live role API | Add last-admin/self-demotion safeguards, audit, and explicit secure provisioning |
| Promotions/coupons/shipping/storefront settings | Persisted admin APIs | Integrate authoritative pricing, checkout redemption, public campaign rendering and schedule rules |
| Customer saved products/looks/outfits | Browser localStorage | Persist to account if cross-device sync is required; merge safely on login |
| Customer addresses/style preferences | In-memory demo state | Add owned, validated, consent-aware persistence APIs and schema |
| Reviews/feedback/replies | Not confirmed as persistent end-to-end; admin samples/prototypes exist | Design verified-purchase policy, submission/moderation/reply APIs, spam controls and audit |
| Revenue/analytics | Sample/prototype display | Define accounting states, returns/refunds, timezone/currency and server-derived aggregates |
| Marketplace moderation | Local fictional queue | Add real listing lifecycle, evidence, reviewer permissions and immutable audit events |
| Runway CMS/audit log/theme controls | Local preview/sample data | Add content/version/publish APIs and persistent append-only audit events |
| User suspension/flags/reason notes | Not supported by current user API | Define status/appeal model and invalidate sessions when access is revoked |

Keep sample data visibly labeled and never blend it with live customer/order data. Do not display sample revenue or reviews as real metrics.

## 7. Security baseline and remaining controls

### Existing controls to preserve

- Admin role is resolved from the database-backed session, not a browser role field.
- SQL values are passed as parameters; keep dynamic SQL identifiers allowlisted.
- Passwords use scrypt; session tokens are random and only their SHA-256 hashes are stored.
- Session cookies are HttpOnly and SameSite=Lax, with Secure in production.
- Product updates are transactional and validate that variant IDs belong to the product.
- Upload checks MIME and detected file signature; product/category image destinations are separated.
- Guest tracking no longer discloses order contents from order number alone; its response is `private, no-store`.
- Do not place API keys/secrets in `NEXT_PUBLIC_*`, client components, commits, screenshots, or handoff text.

### Before production

1. Configure HTTPS, database TLS/network restrictions, backups, monitoring, and least-privilege DB credentials.
2. Add durable rate limits for signup/login/OTP, guest order lookup, newsletter, and uploads; in-memory limits are not reliable across serverless instances.
3. Review CSRF/Origin protections for all cookie-authenticated write APIs. SameSite=Lax is useful but should not be the only control for sensitive admin operations.
4. Add append-only admin audit events for role changes, product/category edits, stock/order changes, promotion changes, and upload metadata.
5. Add last-admin safeguards, session revocation on role/suspension changes, and an audited first-admin bootstrap procedure.
6. Require OTP or a signed tracking token if order details need stronger assurance than order number plus checkout phone.
7. Enforce body-size/time limits at the reverse proxy/hosting layer for multipart uploads and JSON endpoints.
8. Assess Content Security Policy and dependency/image-host policies against the deployed Next.js build; do not add a CSP that breaks the app without testing.
9. Keep secrets in the hosting secret manager. `.env.example` contains names/placeholders only.
10. Run dependency/security scans and review all findings before launch. This handoff is not a security certification.

## 8. Required backend integration sequence

1. **Verify environment and schema.** Confirm the target database, applied migrations, Cloudinary folder/configuration, mail provider, and admin bootstrap. Do not share secret values.
2. **Finish commerce pricing.** Create one server-side pricing service for promotions, coupons, eligibility, stacking/priority, discounts, shipping, and final COD total. Reuse it for any quote endpoint and final order creation. Lock coupon usage and inventory in the order transaction; persist price/discount snapshots.
3. **Finish customer data.** Add owned address and preference APIs with server-side ownership checks and validation. Decide how localStorage saved items merge into an authenticated account.
4. **Build reviews and moderation.** Decide whether only verified purchasers may review, prevent duplicate submissions, moderate status transitions, and retain reviewer/action audit history.
5. **Replace demo analytics/CMS.** Specify revenue definitions and timezone; derive reports from persisted order/return/payment state. Add versioned content records for runway looks, pins, and homepage campaign publication.
6. **Add push only if needed.** Current 15-second polling is functional near-real-time. If adopting SSE/WebSockets, authorize every subscription and event by session/tenant/user, handle reconnect/backoff, and keep polling/fetch as recovery.
7. **Test integration and deployment.** Use a disposable/local database, then staging. Never validate destructive migration commands against production.

## 9. Acceptance and security test plan

### Functional

- Guest and signed-in COD orders: valid order; invalid payload; inactive product; insufficient stock; concurrent last-unit purchase; rollback on insert failure; correct item snapshots.
- Admin catalog: guest gets 401, customer gets 403, admin create/edit succeeds; duplicate product/category slug/SKU returns a conflict; foreign variant IDs are rejected; omitted variant deletion preserves order snapshots.
- Upload: reject unauthenticated/non-admin, unsupported MIME, fake file signature, empty file, over-limit file, unsupported purpose, and missing Cloudinary config; verify only secure Cloudinary URLs persist.
- Order tracking: owner GET succeeds; guest GET cannot retrieve order details; matching checkout phone POST succeeds; wrong/missing phone and unknown order return the same not-found response; phone/order data is not cached or emitted in the response.
- Admin preview: verify it never requests live category/customer/order APIs and that all demo mutations remain local.
- Promotion integration (after backend work): inactive/expired offer, target mismatch, cap, minimum order, usage/per-customer limit, stacking, race conditions, and failed order rollback.
- Customer data: one account cannot read/update another account's saved address, preference, or order.

### Responsive and browser

- Check 390px mobile and 1280px+ desktop for home, catalog, product, checkout, tracking, customer dashboard, `/admin`, and `/admin-preview`.
- Verify no horizontal overflow, broken images, hydration errors, or unexpected console errors.
- Re-test the category form and product/upload flows at mobile and desktop after each UI/API change.

### Project checks

Run from the repository root:

```powershell
npx tsc --noEmit
npm run lint
npm run build
```

The repository currently has no test script/spec suite, so passing these commands alone does not establish API/database security. Report warnings and any environment-dependent checks explicitly.

### Checks completed for this handoff

- `npx tsc --noEmit`: passed.
- `npm run lint`: passed with 0 errors and 9 warnings (existing `<img>` optimization warnings and unused-variable warnings).
- `npm run build`: passed on Next.js 16.5.3.
- Browser checked `/admin-preview` at 390px and 1280px: `scrollWidth === clientWidth`, no page errors, no `/api/*` requests, and the live cart action is hidden.
- Browser checked `/track-order` at 390px and 1280px: `scrollWidth === clientWidth`, no page errors; public categories loaded with HTTP 200. Deliberate fake-order tests returned the same 404 body for missing and non-matching phone, while guest GET returned 401.
- Eight safe-image URL cases passed, including local seeded assets and Cloudinary URLs, and rejection of HTTP, non-Cloudinary hosts, protocol-relative URLs, traversal paths, credentials, and `javascript:`.
- Not tested: successful tracking of a real order, admin-authenticated database writes, Cloudinary upload with live credentials, mail delivery, and production deployment controls.

## 10. Environment variable names (no values)

- `DATABASE_URL`
- `AUTH_OTP_SECRET`
- `RESEND_API_KEY`
- `EMAIL_FROM` and/or `SMTP_FROM` (follow the mail helper's current behavior)
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Never copy actual local `.env` values into this document. Keep `CLOUDINARY_API_SECRET` server-only.

## 11. Claude continuation prompt

> Read `CLAUDE_HANDOFF.md`, this `FRONTEND_BACKEND_HANDOFF.md`, and `AGENTS.md`. Inspect the current worktree and actual database/migration state without printing secrets or making destructive changes. Keep the existing Next.js 16 App Router and PostgreSQL `pg` query architecture unless the owner explicitly chooses another approach. First complete the server-authoritative promotion/shipping/coupon checkout integration, preserving transactional stock and order snapshots. Then add focused tests for authorization, ownership, validation, concurrency, and the relevant mobile UI. Clearly separate persistent features from demo UI and report what was actually tested; do not claim “100% secure” or production-ready without evidence.
