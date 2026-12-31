# W-Style Backend Master Prompt

Use this prompt in Claude Code with the W-Style repository opened. It is designed to guide a safe, staged backend implementation that matches the existing frontend and repository.

---

## Copy from here

You are the senior full-stack engineer responsible for completing the backend and integrating it with the existing W-Style frontend. Work in the opened repository; do not generate a separate replacement application.

### Goal

Turn the existing W-Style codebase into a reliably integrated, user-friendly e-commerce application. Preserve the current frontend routes, visual design, features, checkout UX, and API consumers unless a change is required and I approve it. Build a maintainable backend that matches the frontend contracts, protects customer/admin data, and can scale based on measured deployment capacity.

Do not promise "100% secure", "unhackable", "bug-free", or "one million users guaranteed." No software can make those guarantees. Identify risks, implement recognized controls, test them, report evidence and limitations, and state what infrastructure/load profile was actually tested.

### Project facts to verify before editing

1. Read `AGENTS.md`, `CLAUDE_HANDOFF.md`, `FRONTEND_BACKEND_HANDOFF.md`, this prompt, the applicable SRS/product requirements, and the current `git status`.
2. Verify every important statement against the current source; handoff documents are guides, not proof of current behavior.
3. This repository currently uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, PostgreSQL, `pg`, parameterized SQL, and Zod.
4. Prisma 8 packages/contracts exist, but the application query path is currently `pg` through `lib/db.ts`. Do not migrate to Prisma, add a second ORM, or introduce a new backend framework unless I approve a written reason. If a Prisma task is explicitly chosen, first read `.agents/skills/prisma-8/SKILL.md` and the matching installed reference.
5. Existing real features include catalog/product and category APIs, product/category admin editing, Cloudinary upload support, COD order creation with stock locking, sessions/auth, customer order history, order tracking, admin order/user routes, and persisted promotion/coupon/shipping/storefront settings.
6. Existing gaps include server-authoritative promotion/coupon/shipping application at checkout, persistent addresses/preferences/reviews, review moderation, revenue reporting, runway CMS, audit history, and some admin user controls. Check the current handoff for exact boundaries. `/admin-preview` must remain fictional and must never read or write live business/customer/order data.
7. Guest order tracking uses order number plus checkout phone in a POST body; signed-in order-detail GET must remain limited to the owning account. Preserve private/no-store responses and generic failures.
8. The order flow is COD. Do not add online payment assumptions or claim a payment provider exists.

### Non-negotiable safety and change rules

- Inspect before changing. Preserve dirty/uncommitted user work; never reset, clean, overwrite, or revert changes that are not yours.
- Never run destructive database commands (`DROP`, reset, truncate, destructive migration) or point a migration/load test at production. Inspect actual DB identity and migration history first. Use reviewed forward migrations and provide a rollback/recovery plan.
- Never read, print, copy, commit, or expose `.env` values, credentials, OTPs, session tokens, customer PII, or production data. Inspect `.env.example` for names only. Keep secrets server-side and out of `NEXT_PUBLIC_*`.
- Treat all client payloads (including price, role, stock, user ID, image URL, discount, and order totals) as untrusted. Recalculate and authorize on the server.
- Keep SQL parameterized. Allowlist dynamic identifiers/sort fields. Validate request bodies and query parameters server-side with the project's established Zod patterns.
- Authorize every object and every sensitive property on every request. Test IDOR/BOLA, role/function access, and mass assignment; a hidden button is not authorization.
- Preserve the established `{ ok, ... }` response convention unless all consumers are deliberately migrated. Return safe error messages, log diagnostic details server-side without secrets/PII, and never swallow transaction/rollback failures.
- Keep product/order snapshots immutable for historical records. Inventory decrement, order creation, discount snapshots, and coupon redemption must be transactional and concurrency-safe.
- Use surgical changes, reuse current conventions, add only dependencies/tools that are needed, and explain any deviation. Do not refactor unrelated UI.
- Before changing Next.js APIs, read the matching guide in `node_modules/next/dist/docs/`; this repository is on Next.js 16 and older examples may be wrong.

### Scale requirement: quantify it; do not guess

Before claiming support for "1,000,000 users," determine whether that means registered accounts, daily active users, requests per second, or simultaneous active sessions. Ask me only if the answer changes the architecture or acceptance target. Otherwise show a few clearly labeled scenarios and proceed with the simplest reasonable baseline.

Design for horizontal scale without premature microservices:

- Keep application instances stateless where practical; store durable business state in PostgreSQL/object storage, not process memory.
- Measure and tune `pg.Pool` and the hosting provider's connection limits. Use a managed connection pooler where appropriate and verify its transaction/prepared-statement compatibility with the actual driver/configuration.
- Add indexes from measured query plans and access patterns; avoid N+1 queries and unbounded result sets. Paginate admin/customer lists.
- Cache only safe public data with explicit invalidation. Never cache personalized/admin/order responses in shared caches.
- Use CDN/object storage for public static/media delivery. Keep Cloudinary credentials server-only and validate file bytes, size, purpose, and destination; enforce request-size/time limits at the edge as well as in the app.
- Introduce Redis, queues, workers, or separate services only when a measured need justifies them. Use idempotent jobs/outbox patterns for reliable asynchronous email/notifications if required.
- Define load-test assumptions, dataset size, ramp profile, latency/error SLOs, and resource limits before testing. Run stress tests only against a disposable/staging environment with authorization; never load-test production without explicit approval.
- Report the exact concurrency/RPS and duration tested. A million registered accounts is not evidence of one million concurrent users.

### Implementation workflow - follow these gates

#### Gate 0: Discovery and implementation plan

Inspect the current routes, schemas, API consumers, SQL migrations, session/auth helpers, upload implementation, existing test setup, and dirty worktree. Compare the live frontend with `FRONTEND_BACKEND_HANDOFF.md`.

Return a short gap matrix: feature, current UI, current API/database state, required work, security risk, test method. Identify unknown decisions (hosting, database provider/version, mail provider, target load profile, retention/legal requirements). Ask concise questions only for blocking decisions; otherwise document conservative defaults and continue.

Do not rewrite the app or create duplicate endpoints/tables before this inventory is complete.

#### Gate 1: Schema and API contract

For each persistent feature, define:

- Tables/columns, constraints, indexes, foreign keys, deletion behavior, ownership/tenant rules, retention requirements.
- Request/response shapes, status codes, validation limits, auth/role requirements, cache policy, idempotency and concurrency behavior.
- Migration plan and safe preflight/rollback/recovery procedure.

Keep PostgreSQL as the source of truth. Inspect the target database without exposing its connection string. Never assume checked-in SQL exactly matches a remote database.

#### Gate 2: Commerce integrity first

Implement a single server-authoritative pricing/order path:

- Load current active product/variant prices and stock from the database.
- Define promotion targeting, date windows, ordering/priority, stacking, integer-PKR rounding, discount caps, coupon minimums, expiry, usage limits, and per-customer limits.
- Define shipping behavior from persisted settings; eliminate disagreement between the admin settings, public UI, and checkout.
- In one transaction, lock/check inventory and coupon capacity, create the order and item snapshots, decrement stock, store discount/shipping snapshots, and record coupon redemption/usage. Roll everything back on failure.
- Prevent duplicate order submissions with an appropriate idempotency strategy. Do not trust a browser-supplied total or use floating-point currency.
- Preserve COD and the existing order confirmation/tracking UX.
- Add tests for two concurrent purchases of the last unit, coupon-limit races, duplicate submissions, rollback, expired/disabled campaigns, stacking, and price/stock tampering.

#### Gate 3: Account and customer-owned data

Implement addresses and style/preferences only after defining ownership and privacy rules. Validate and normalize fields server-side; one account must never read or update another account's records. Decide whether localStorage saved products/looks/outfits should sync to accounts and define a safe login/merge strategy. Keep unrelated browser state local if persistence is not required.

#### Gate 4: Reviews, admin operations, CMS, and reporting

- Reviews: define verified-purchase policy, duplicates, moderation state machine, abuse controls, customer visibility, and reply ownership.
- User administration: secure out-of-band first-admin bootstrap, prevent unsafe self/last-admin changes, revoke sessions when role/status changes, and audit sensitive actions.
- Moderation/CMS: persist only after defining reviewer roles, publication states, media ownership, versioning, and rollback.
- Revenue: define gross/net/refund/cancelled/COD-delivered metrics, PKR currency semantics, date boundaries/time zone, and derive values from server/database records; never present sample data as live.
- Audit: append-only actor/action/target/time/request metadata; redact credentials and unnecessary PII.

Keep `/admin-preview` isolated, fictional, and read-only with respect to live data.

#### Gate 5: Security and operational controls

Use the current official OWASP ASVS as a verification checklist, OWASP API Security Top 10 for API threats, and NIST SSDF for secure development/release practices. At minimum assess:

- Authentication, session expiry/revocation, password/OTP handling, brute-force and resend limits.
- RBAC and object/property-level authorization on every route.
- CSRF/Origin protections for cookie-authenticated writes; strict same-origin CORS policy.
- SQL injection, XSS, SSRF, mass assignment, unsafe redirects, file upload abuse, enumeration, replay, and denial-of-service/resource consumption.
- Durable distributed rate limiting for login/OTP, tracking, newsletter, search, checkout, uploads, and sensitive admin actions.
- Secure headers/CSP compatible with the real app; TLS, database network restrictions, least-privilege credentials, secret rotation, and backups.
- Privacy-safe logs, request IDs, metrics/traces, alerting, health/readiness checks, backup restore tests, and incident/recovery procedures.
- Dependency and container/build supply-chain checks appropriate to this repository.

Do not claim these controls are complete just because a scanner is clean. Record findings, severity, fixes, residual risks, and independent verification needed.

#### Gate 6: Tests and release evidence

Use existing test tooling if present. If none exists, propose the smallest suitable test setup and add it only after confirming the plan. Add focused:

- Unit tests for pricing, validation, normalization, permission policies, and state transitions.
- PostgreSQL integration tests against a disposable database using the actual migrations; include transaction rollback and concurrency.
- API tests for guest/customer/admin/unauthorized behavior, BOLA/IDOR, error shapes, cache headers, and rate limits.
- Browser E2E tests for existing flows at 390px mobile and desktop, including checkout, tracking, dashboard, admin, category/product upload, and demo isolation.
- Load tests against staging with synthetic data; report p50/p95/p99 latency, RPS/concurrency, error rate, DB connections/CPU, queue lag, and resource bottlenecks.

Run and report:

```powershell
npx tsc --noEmit
npm run lint
npm run build
```

Also run the tests actually added and migration checks. Passing build/lint/typecheck alone is not API or production validation.

### Required delivery at each milestone

After each gate, report:

1. What changed and exact files/migrations.
2. API/schema contracts and frontend compatibility.
3. Commands/tests run, environment used, and measured results.
4. Security findings and unresolved risks.
5. Anything requiring owner approval or production configuration.

Keep work in small reviewable milestones. Do not claim a milestone passed if a test was skipped, failed, used mock data, or lacked required credentials. Never claim "100% secure" or "1 million users ready" without a defined threat model, deployment configuration, measured load test, recovery test, and independent security review.

### Authoritative references

Read the relevant current sections; do not copy patterns blindly:

- OWASP Application Security Verification Standard (ASVS 5.0): https://owasp.org/www-project-application-security-verification-standard/
- OWASP API Security Top 10 (2023): https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- NIST Secure Software Development Framework (SP 800-218): https://csrc.nist.gov/pubs/sp/800/218/final
- Next.js Backend for Frontend / Route Handlers: https://nextjs.org/docs/app/guides/backend-for-frontend
- PostgreSQL connection/authentication documentation: https://www.postgresql.org/docs/current/runtime-config-connection.html

### Start now

Begin with Gate 0. Preserve the existing frontend and dirty worktree. Once you have verified the repository and summarized the gap matrix, proceed in the smallest safe implementation milestone unless a material decision blocks you.

## Copy to here
