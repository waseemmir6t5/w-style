jo fronend rehta wo backend intergrate hony k bd # W-Style Frontend and Backend Integration Handoff

This document is the implementation map for continuing W-Style with Claude or another engineer. It describes what is connected today, what is a prototype, how the frontend expects APIs to behave, and what must be verified before launch. It is not a claim that every feature is production-ready or that security risk is zero.

For a staged, copy-paste implementation prompt, use [`CLAUDE_BACKEND_MASTER_PROMPT.md`](./CLAUDE_BACKEND_MASTER_PROMPT.md).

## 1. Quick status

W-Style is a responsive Pakistani menswear storefront and admin/customer portal built with Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, PostgreSQL, `pg`, and Zod. The live application uses parameterized SQL through `lib/db.ts`; the checked-in Prisma 8 contract is not the active application query layer.

The storefront has database-backed catalog, transactional checkout, user sessions, customer order history, and some admin operations. Checkout supports COD plus owner-configured manual bank/wallet transfers; transfer orders remain pending until an owner verifies the submitted reference. Product/category edits and uploads are wired to protected admin APIs. Several dashboard modules remain sample UI.

Do not label the full product “100% complete,” “fully secure,” or “production-ready.” In particular:

- Promotion/coupon records persist in the admin; promotions and coupons are not yet authoritative in customer pricing or COD checkout. Shipping settings are read by the server when calculating COD shipping.
- Announcement and homepage campaign settings now appear on the public storefront only during their configured schedules; `/admin-preview` does not request live campaign data.
- Verified-purchase product reviews and their admin moderation queue are backed by `db/migrations/003_product_reviews.sql`; apply that migration before using them. Revenue reporting, marketplace moderation, runway CMS, and general audit history remain prototypes.
- Customer addresses and style preferences are local preview state; saved items/outfits are browser-local.
- Catalog/order refresh is 15-second polling, not push/WebSocket synchronization.
- Real admin-authenticated edits/uploads and the mail-provider flow still need environment-backed end-to-end testing.
- Public guest tracking now verifies the checkout phone as well as the order number. This reduces order-number enumeration risk but is not OTP verification; add durable rate limiting and consider OTP before launch.
- Bank transfer, EasyPaisa, NayaPay, JazzCash, and SadaPay are manual transfer options only. They appear only after the owner configures receiving-account details. There is no hosted/automatic gateway, settlement callback, or refund integration; do not treat a customer-entered reference as proof of payment.
- `db/migrations/004_manual_payment_methods.sql` has been applied to the configured database and verified (`orders.payment_status` exists; five payment-method rows were seeded). `005_single_owner_admin.sql` remains unapplied; review the current admin accounts and intended owner before applying it.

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
3. `POST /api/orders` validates checkout fields, validates a transfer reference, confirms the chosen method is enabled, locks each variant row, checks product activity and stock, calculates prices from PostgreSQL, decrements stock, and inserts the order/items in a transaction.
4. COD orders are due on delivery. Transfer orders store a recipient snapshot and remain `awaiting_verification`; the server never marks them paid from a client claim. The owner can verify/reject them from the order queue. Rejection or cancellation before dispatch releases reserved inventory once; dispatched/delivered orders cannot be cancelled from that screen.
5. Delivered COD orders can be marked paid by the owner after confirming cash collection. A delivered status alone does not assert that payment was received.
6. The server reads the configured shipping threshold and fee; it does not yet apply promotions or coupons.
7. Signed-in customers see orders filtered by their session user ID. Guest tracking requires an order number plus the exact phone entered at checkout.

### Admin access and demo isolation

- `/admin` requires a server session with `role === "admin"`. Each admin API must repeat server-side authorization; hiding a UI control is not authorization.
- Signup creates customers, not admins. Provision the first admin out of band using a reviewed, access-controlled process; never add an admin signup option or trust a client-supplied role.
- Migration 005 enforces at most one `admin` row but does not choose the owner identity. It is intentionally not applied until the database's current admins and intended owner have been reviewed.
- Migration 004 does not retroactively restore stock for orders cancelled before it was installed; their fulfilment history is ambiguous and needs a deliberate inventory reconciliation.
- Admin payment settings contain store-owned receiving details only; never put bank credentials, PINs, OTPs, or gateway secrets in them.
- `/admin-preview` is a separate fictional-data experience. Keep its APIs, content, and actions isolated from live customer, category, product, order, and upload data.
- The shared header skips session/shipping API requests on direct preview loads, hides the live cart action, and the category bar does not fetch live categories on `/admin-preview`.
- Session cookie: `ws_session`, HttpOnly, SameSite=Lax, Secure in production, seven-day expiry. The database stores a hash of a random session token.

## 3. User-facing routes and current behavior

| Route | Current behavior |
|---|---|
| `/` | Editorial storefront, database-backed category tiles and featured catalog data |
| `/products`, `/collections/[slug]` | Search/filter/sort catalog |
| `/products/[slug]` | Product images, details, variants, stock-aware add-to-cart |
| `/checkout` | COD and configured manual bank/wallet transfers; server recalculates product prices and stock |
| `/track-order` | Guest lookup by order number plus checkout phone |
| `/signup`, `/login`, `/forgot-password` | Account flows; registration has email OTP UI/API and requires migration/mail configuration |
| `/dashboard` | Signed-in user's order history; saved/style/address features have mixed persistence |
| `/runway` | Live catalog/variant selector with selected photos from multiple outfit categories arranged together in an animated liquid-glass studio. Photos are not composited or fit-validated. |
| `/outfit-builder` | Styling experience using active products and variants |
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
| `/api/products/[slug]/reviews` | `GET`, `POST` | Public published reviews and summary; signed-in customers may submit one pending review after a delivered order containing that product |
| `GET /api/runway-assets` | Public | Active avatar and exact product-variant GLB asset metadata; no Cloudinary management IDs |
| `GET /api/orders` | Signed-in | Returns only orders where `orders.user_id` matches the current session |
| `POST /api/orders` | Guest or signed-in | Creates COD order. Accepts delivery fields plus `{ items: [{ variant_id, quantity }] }`; ignores client price/stock totals and performs the authoritative calculation/stock decrement in a transaction |
| `GET /api/orders/[orderNumber]` | Signed-in owner | Returns order details/items only when the session owns that order; response is private/no-store |
| `POST /api/orders/[orderNumber]` | Public read-only lookup | JSON body `{ "phone": "..." }`; compares normalized digits against the stored checkout phone. Unknown order and mismatched phone share the same not-found response. Phone is not returned. |
| `POST /api/newsletter` | Public | Validates and stores a newsletter email |
| `GET /api/storefront-promo` | Public | Returns only currently scheduled announcement and homepage campaign content |

Do not move phone verification into a URL/query string: URLs are commonly retained in browser history, access logs, and analytics. Add durable IP/device rate limiting and abuse monitoring for guest lookup. Stronger assurance requires an OTP or another verified contact channel.

### Admin APIs

All endpoints below require a current session and `admin` role on the server.

| Endpoint | Methods | Current purpose |
|---|---|---|
| `/api/admin/products` | `GET`, `POST`, `PATCH` | List, create products, and update stock |
| `/api/admin/products/[id]` | `PUT` | Transactional full product/image/variant update. Submitted existing variant IDs must belong to that product. Omitted variants are deleted; order item snapshots remain, and the schema uses `ON DELETE SET NULL` for the optional variant relation. |
| `/api/admin/products/uploads` | `POST` | Product/category image upload to separate Cloudinary folders; server checks role, declared MIME, file signature, and 8 MB file size |
| `/api/admin/runway-assets` | `GET`, `POST` | List or upload 3D assets; server checks admin role, GLB 2.0 structure, 50 MB limit, rights confirmation, profile/variant association, and Cloudinary raw storage |
| `/api/admin/runway-assets/[id]` | `PATCH`, `DELETE` | Activate/deactivate or permanently remove a registered asset and its Cloudinary raw file; admin role required |
| `/api/admin/categories` | `GET`, `POST` | List/create categories; category slug max is 80 characters (matching the base SQL schema) |
| `/api/admin/orders` | `GET`, `PATCH` | List orders and update order status |
| `/api/admin/users` | `GET`, `PATCH` | List up to 200 users with email-verification state and change customer/admin roles; no suspension/flag/note workflow or audit event is implemented |
| `/api/admin/promotions` | `GET`, `POST`, `PATCH`, `DELETE` | Persist promotion configuration |
| `/api/admin/coupons` | `GET`, `POST`, `PATCH`, `DELETE` | Persist coupon configuration/redemption summaries |
| `/api/admin/shipping` | `GET`, `PATCH` | Persist shipping settings consumed by the server's COD shipping calculation |
| `/api/admin/storefront-promo` | `GET`, `PATCH` | Persist scheduled announcement and homepage campaign content consumed by the public storefront endpoint |
| `/api/admin/reviews` | `GET`, `PATCH` | List reviews and publish, hide, return to pending, or update store replies; each moderation/reply action is persisted in review event history |

Product image payloads accept only same-origin `/images/...` paths or HTTPS `res.cloudinary.com` URLs. The product uploader relies on Cloudinary environment variables. Runway GLBs use a Cloudinary raw folder; optional admin-only reference images use a separate image folder and accept signature-checked JPEG, PNG, or WebP files up to 8 MB. Infrastructure must enforce request-body limits because multipart parsing can allocate request data before application checks the parsed file size.

The customer-facing Runway shows selected catalog product photos from different outfit categories together in an animated, model-free liquid-glass board. It does not claim that garments are fitted or altered to reflect size/color. Catalog size/color/stock remain authoritative for selection and cart; if product variant details fail to load, its catalog photo may remain visible but the item cannot be purchased until the variant data is available. The protected admin GLB registry and viewer remain separate from this product-photo board. Realistic outfit try-on still requires authorized human model cutouts and size-aware garment layers or compatible rigged avatars/garment assets with fit validation, plus privacy controls if using an external service.

### Authentication APIs

The current auth surface includes `/api/auth/signup`, `/login`, `/logout`, `/me`, `/forgot-password`, `/verify-otp`, `/verify-registration`, and `/resend-registration-otp`. Registration and password recovery are separate OTP flows. Check `lib/auth.ts`, `lib/auth-otp.ts`, and the corresponding route handlers before changing token, cookie, attempt, or resend semantics. The registration migration and production email provider are prerequisites for end-to-end validation.

## 5. Data and migration map

- `db/schema.sql`: categories, products, product images, variants, orders, order items, newsletter subscribers, and Runway asset metadata.
- `db/auth_schema.sql`: users, sessions, and optional order ownership.
- `db/migrations/001_registration_otp.sql`: pending registration/email verification state.
- `db/migrations/001_promotion_shipping_system.sql`: promotions, coupons/redemptions, shipping/storefront configuration, order discount snapshots.
- `db/migrations/002_runway_tryon_assets.sql`: admin-managed avatar, animation, product-variant GLB and optional reference-image metadata. Apply this migration before using the live Runway asset manager.
- `db/migrations/003_product_reviews.sql`: verified-purchase product reviews, moderation state, public store replies, and review event history. Apply before enabling customer submissions or admin moderation.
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
| Promotions/coupons/shipping/storefront settings | Promotions, coupons, shipping and scheduled storefront content persist; shipping and announcement/campaign display are integrated | Integrate authoritative promotion/coupon pricing and checkout redemption |
| Customer saved products/looks/outfits | Browser localStorage | Persist to account if cross-device sync is required; merge safely on login |
| Customer addresses/style preferences | In-memory demo state | Add owned, validated, consent-aware persistence APIs and schema |
| Reviews/feedback/replies | Persistent after applying `003_product_reviews.sql`; signed-in customers need a delivered order, reviews remain pending until admin approval, and moderation/replies create review events | Add durable submission rate limits and broader admin audit coverage before production |
| Revenue/analytics | Sample/prototype display | Define accounting states, returns/refunds, timezone/currency and server-derived aggregates |
| Marketplace moderation | Local fictional queue | Add real listing lifecycle, evidence, reviewer permissions and immutable audit events |
| Runway 3D asset registry | Admin-gated GLB uploads/viewer remain separate from the customer-facing animated 2D guide | Apply the migration before registry use; provide authorized rigged avatars and size-specific variant meshes, validate mappings on target devices, and add a separate audit trail |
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
- Runway uploads validate a GLB 2.0 header/JSON chunk (50 MB application limit) and optional image signatures (8 MB; JPEG/PNG/WebP), require a server-authorized admin, usage-rights confirmation, fit-review attestation/reference, and same-origin Origin header; new assets stay inactive until an admin previews and activates them. Preview images are admin references only, never substitutes for 3D models. Catalog size labels are never auto-mapped to body profiles. Replacement/removal cleans up Cloudinary image files; permanent asset deletion removes the image and registered raw GLB.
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
4. **Extend reviews and moderation.** The current review workflow requires a signed-in delivered purchase, prevents duplicate reviews per product, and records moderation/reply events. Add durable submission rate limits and broader moderation controls before production.
5. **Replace demo analytics/CMS.** Specify revenue definitions and timezone; derive reports from persisted order/return/payment state. Add versioned content records for runway looks, pins, and homepage campaign publication.
6. **Add push only if needed.** Current 15-second polling is functional near-real-time. If adopting SSE/WebSockets, authorize every subscription and event by session/tenant/user, handle reconnect/backoff, and keep polling/fetch as recovery.
7. **Test integration and deployment.** Use a disposable/local database, then staging. Never validate destructive migration commands against production.

## 9. Acceptance and security test plan

### Functional

- Guest and signed-in COD orders: valid order; invalid payload; inactive product; insufficient stock; concurrent last-unit purchase; rollback on insert failure; correct item snapshots.
- Manual transfer: disabled method rejected, missing/short/oversized reference rejected, enabled method creates a pending-verification order, unverified transfer cannot be confirmed/dispatched, and owner verify/reject is idempotency-guarded with inventory release on rejection/cancellation.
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

The repository has focused TypeScript tests but no single npm test script. Passing these checks alone does not establish API/database security. Report warnings and any environment-dependent checks explicitly.

### Checks completed for this handoff

- `npx tsc --noEmit`: passed.
- `npm run lint`: passed with 0 errors and 11 warnings (existing `<img>` optimization warnings and an unused-variable warning).
- `npm run build`: passed on Next.js 16.5.3.
- `npx tsx --test` over the six `*.test.ts` files in `components/` and `lib/`: 15 passed, 0 failed.
- Browser checked `/admin-preview` at 390px and 1280px: `scrollWidth === clientWidth`, no page errors, no `/api/*` requests, and the live cart action is hidden.
- Browser checked `/track-order` at 390px and 1280px: `scrollWidth === clientWidth`, no page errors; public categories loaded with HTTP 200. Deliberate fake-order tests returned the same 404 body for missing and non-matching phone, while guest GET returned 401.
- Latest storefront audit checked active collection listings, color/size/sale/stock filtering, newest sorting, product variant selection, checkout rendering without submitting an order, and a 390px collection/filter view with no horizontal overflow. Unauthenticated `/admin` redirects to sign-in. `/admin-preview` intentionally returns 404 in production; it is a local fictional-data preview only.
- The current database is missing the `product_reviews` relation: the public reviews endpoint returns HTTP 500 until `003_product_reviews.sql` is applied. The product page now shows that load error without falsely claiming there are no reviews.
- Eight safe-image URL cases passed, including local seeded assets and Cloudinary URLs, and rejection of HTTP, non-Cloudinary hosts, protocol-relative URLs, traversal paths, credentials, and `javascript:`.
- Not tested: successful tracking of a real order, admin-authenticated database writes, actual COD order submission, Cloudinary upload with live credentials, mail delivery, and production deployment controls.

### Payment implementation validation

- `npx tsc --noEmit`: passed.
- `npm run lint`: passed with 0 errors and 12 warnings (unused variables and `<img>` optimization warnings).
- Focused TypeScript tests: 18 passed, 0 failed, including transfer-reference validation and payment-state eligibility.
- `npm run build`: exited successfully. Its earlier page-generation log reported the missing `payment_method_settings` table; migration 004 has since been applied and verified. The missing `product_reviews` relation remains a separate issue.
- After migration 004, `/admin` returned HTTP 200 without the reported runtime error, and `/api/payment-methods` returned HTTP 200 with no enabled methods; the owner still needs to configure receiving details.
- Browser check: checkout retained COD, showed an enabled EasyPaisa choice and required reference/account details using a mocked settings response, and had no horizontal overflow at 390px. No order was submitted.
- Not tested: actual transfer settings persistence, COD/manual-transfer order creation, owner verification/rejection against a database, or payment settlement. Migration 005 remains unapplied pending review of the intended sole owner.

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
