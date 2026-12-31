# W-Style Frontend Improvement Brief

**Prepared:** 2026-12-31  
**For:** An AI coding assistant working in this repository  
**Goal:** Improve the existing W-Style frontend without replacing working features or breaking its live data/API flows.

## 1. Current assessment

The project has a substantial frontend, including the dual-portal additions below. It is **not accurate to call the entire frontend fully QA'd**:

- The homepage, product listing, collection pages, product details, search, cart, COD checkout, signup/login/password recovery, order tracking, customer dashboard, admin workspace, runway, outfit builder, and policy page all have implemented UI.
- Signup now includes an email-verification step, resend action, cooldown display, loading states, and error/information messages. Signup verification APIs are present. The database migration and actual email delivery still need end-to-end verification.
- I inspected the live local homepage and `/checkout`; both rendered. Checkout showed the intended empty-bag state. The browser console also showed 401 requests to `/api/auth/me` while unauthenticated; verify this is handled as an expected guest state rather than a user-visible error.
- I inspected `/collections/jackets`; the page rendered a “Winter Jackets” title, then an inner generic “Shop All Menswear” heading. The first browser snapshot was taken before catalog loading settled, so its temporary 0 count is not evidence of missing products. Direct local API checks returned products for every inspected category: jackets 47, jeans 50, t-shirts 40, shoes 44, shalwar-kameez 48, shirts 51, and trousers 51. The generic collection heading mismatch is clear.
- Browser spot checks covered the homepage, `/outfit-builder`, and `/runway` at 390px and 1280px with no horizontal overflow. A live catalog search returned products and its visible images loaded. Guest `/dashboard` and `/admin` navigation was checked; both remain behind existing authentication, and authenticated customer/admin flows were not browser-tested.
- `npx tsc --noEmit` passed. `npm run lint` completed with **0 errors and 10 warnings** (existing `<img>` optimization and unused-variable warnings).
- `npm run build` passed after the dual-portal implementation. No automated UI test suite or test script was found in `package.json`.

Treat this as a source/live-local spot assessment, not as proof that production data, deployment, or every browser state is correct.

## 2. Product context and existing visual language

W-Style is a Pakistan-focused menswear store with PKR prices and COD messaging. Preserve the current premium/editorial direction unless a clear issue justifies an adjustment:

- Warm cream/beige surfaces (`#F4F0E8`, `#EEEAE1`, `#FFFDF8`)
- Near-black text and controls (`#171717`)
- Muted dark red accent (`#A52B32`)
- Editorial uppercase labels, generous typography, fashion/product imagery, subtle borders
- Tailwind CSS 4 and shared theme variables/classes in `app/globals.css`

Do not redesign it into a generic SaaS dashboard or apply a new palette globally. Improve hierarchy, consistency, readability, and commerce usability while retaining W-Style branding.

## 3. Frontend routes and relevant components

### Public storefront

- `/` — `app/page.tsx`: editorial hero, trending/new arrivals, campaign banners, category discovery, COD trust information.
- `/products` — `app/products/page.tsx` → `components/ProductListing.tsx` + `components/FilterBar.tsx`.
- `/collections/[slug]` — `app/collections/[slug]/page.tsx` → `components/CatalogShell.tsx`.
- `/products/[slug]` — `app/products/[slug]/page.tsx` → `ProductDetailClient`, `ProductGallery`, `VariantSelector`, `ProductAccordion`, `SizeGuideModal`.
- Shared shell: `app/layout.tsx`, `AnnouncementBar`, `SiteHeader`, `CategoryBar`, `SiteFooter`.
- Overlays: `SearchDrawer`, `CartDrawer`, `InquiryDrawer`, `SizeGuideModal`.

### Shopping/account

- Cart state: `components/CartProvider.tsx`, persisted in browser localStorage.
- Checkout: `/checkout` → `components/checkout/CodCheckoutForm.tsx`, `OrderSummary.tsx`, `OrderReceiptCard.tsx`.
- Account: `/signup`, `/login`, `/forgot-password`, `/dashboard`.
- Order tracking: `/track-order`.
- Policies: `/policies` plus any existing policy subroutes.
- Customer dashboard: `/dashboard` → `components/dashboard/CustomerPortalWorkspace.tsx`. Orders use the existing order APIs and reorder adds current in-stock variants to the existing `CartProvider`; saved items use the shared browser-only saved-items provider. Addresses and preferences are session-only previews.
- Outfit builder: `/outfit-builder` → `components/OutfitBuilder.tsx`. Search uses the existing product API; variant selection and adding to bag use the current catalog and cart. Saved outfits are local browser demo state.
- Runway: `/runway` → `components/runway/RunwayExperience.tsx`. Six original inline SVG illustrations, local sample product details, and the styling bag are demo content; this is not photorealistic try-on.

### Admin

- `/admin` preserves the existing server-side admin-session/role guard and renders `components/dashboard/AdminPortalWorkspace.tsx`.
- Workspace sections: overview, users, catalog/variants, offers, revenue, low stock, runway/builder CMS, moderation, and audit/appearance.
- Existing product, promotion/shipping, inventory/order, and user-role tools stay connected to their existing APIs. Revenue, offers preview, restock preview, CMS changes, moderation, and audit entries are illustrative/session-only UI; do not describe them as persisted store operations.
- The extra passcode panel is a frontend demo gate only and is not security. It must not replace or weaken the existing server-side admin role check.

## 4. Data and integration constraints

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4.
- PostgreSQL data is queried directly through `pg` in the active app paths.
- Public catalog and product detail read database data. Do not replace these with hardcoded demo arrays or static mock cards.
- `/products` uses `ProductListing` with query-parameter filters and server-side SQL listing/pagination.
- `/collections/[slug]` uses a different client-driven `CatalogShell`, which fetches `/api/products` and then filters/paginates in the browser. Review and align the two experiences rather than adding a third catalog implementation.
- Product variant stock, prices, order totals, coupons, and shipping shown in UI are not authoritative. Do not make a UI-only price/discount change or treat browser state as final checkout truth.
- Cart contents are localStorage data; server order creation validates current stock/pricing.
- Signup UI uses `/api/auth/signup`, `/api/auth/resend-registration-otp`, and `/api/auth/verify-registration`. Keep password-reset OTP endpoints separate.
- Header/category links are currently partly hardcoded while homepage/catalog categories are data-driven. Before removing or adding navigation links, compare them with actual database categories and product records. Seed data may not represent the live local database.
- Do not change API response shapes, database schema, auth rules, or product data merely to make a frontend screenshot look better. If frontend/backend work is necessary, make the smallest compatible change and explain why.

## 5. Confirmed and likely improvement areas

### P0 — Make storefront routes consistent and truthful

1. **Unify catalog behavior.** `/products` and category pages currently use different listing implementations and filter experiences. Consolidate around the existing approach that best supports server-side data, query-string sharing/back-forward behavior, pagination, and category-specific context.
2. **Fix collection context.** The collection page's category-specific title is followed by the generic “Shop All Menswear” heading in `CatalogShell`. Pass the current collection name/description into the listing UI and render an accurate title and description.
3. **Verify real result states.** For a category with products, confirm the settled page shows those products, not a persistent loading or false empty state. For a truly empty category/search, show a clear empty state and useful way to recover.
4. **Audit category navigation.** Check all header, category-bar, footer, campaign, and homepage category links against real route/database slugs. Keep existing valid collections; remove or clearly handle only links that are genuinely unavailable.
5. **Keep loading/error/empty states distinct.** Do not show “No results” while products are still loading. Preserve retry behavior for network/API errors.

### P1 — Improve the shopping journey

- Review whether the two stacked desktop navigation rows (main nav plus category bar) are intentionally useful or redundant; reduce clutter without hiding important categories or tracking.
- Ensure nav is easy to use on mobile, categories do not wrap/overflow invisibly, and active states are communicated beyond color alone.
- Check product cards for consistent image ratios, useful alt text, price/sale clarity, readable titles, and accessible keyboard focus. Do not hide the only action on touch devices.
- Verify product pages for variant selection, out-of-stock behavior, quantity bounds, selected image/variant consistency, fit guide, add-to-cart feedback, and mobile sticky add-to-bag overlap with safe areas.
- Verify search and cart overlays can be opened/closed by keyboard, Escape, backdrop, and close buttons; manage focus on open/close and prevent keyboard focus escaping a modal while open.
- Ensure cart drawer and checkout present the same line items, quantities, shipping thresholds, and estimated/confirmed total, clearly distinguishing estimates from server-confirmed totals.
- Preserve form values and provide clear recovery on OTP resend, invalid/expired verification codes, network errors, and checkout stock conflicts.
- After checkout success, make the order number/status/next step clear and provide tracking/account links.

### P1 — Accessibility and responsive QA

- Check keyboard-only navigation, visible focus, semantic landmarks, heading order, form labels, validation/error announcements, dialog naming, escape handling, and focus restoration.
- Respect `prefers-reduced-motion` for image reveals, transitions, and animated skeletons.
- Check contrast for muted text, red-on-cream, disabled controls, and text over hero images. Do not use color as the sole status indicator.
- Inspect at least 360px, 390px, 768px, 1024px, and 1440px viewports. Look for overflow, clipped labels, too-small controls, sticky elements covering content, drawers that cannot scroll, and two-column layouts that become cramped.
- Confirm touch targets are comfortably usable on phones.
- Run screen-reader spot checks for signup OTP, catalog filters, cart dialog, image galleries, and order status.

### P2 — Performance and finishing polish

- Audit current `<img>` usages reported by ESLint. Prefer Next.js image optimization where compatible with local and any supported remote image URLs. Do not add broad remote-host allowances or break local uploaded images.
- Confirm hero/LCP image priority and dimensions; lazy-load below-fold media and avoid layout shifts.
- Avoid duplicate catalog fetches or downloading every product when a paginated server listing is appropriate.
- Use consistent PKR formatting, button sizes, spacing, border radii, focus treatment, and loading patterns.
- Review mobile image crop and image failures/fallbacks without inventing misleading product imagery.
- Avoid gratuitous animation, redesign, new dependencies, or abstraction layers.

### Admin UI

- Check `/admin` at mobile and tablet widths. It contains multiple operational managers and may be long; improve section navigation/grouping only if it measurably helps usability.
- Ensure every save/upload action has pending, success, and explicit error feedback; destructive actions have a clear confirmation; forms have labels and errors.
- Do not weaken server-side admin checks or make admin data public to fix a UI loading issue.

## 6. Required audit and implementation approach for the AI

1. Read `AGENTS.md`, this brief, and `CLAUDE_HANDOFF.md`; inspect the current git status and relevant diffs. The worktree may contain user-owned changes; never revert unrelated edits.
2. Confirm current routes and code before trusting this document. The brief records known findings, not permission to assume implementation has not changed.
3. Inspect installed Next.js 16 documentation under `node_modules/next/dist/docs/` before making framework-specific changes. Do not copy conventions from older Next.js versions blindly.
4. If browser tools are available, inspect the running app and test desktop and mobile layouts. If unavailable, state that visual QA was not performed; do not claim screenshot verification.
5. Separate **functional defects** from **visual polish**. Fix genuine broken routes/flows first, then improve appearance without changing intended business behavior.
6. Make focused changes in small phases. Reuse existing components/theme tokens, and keep the current palette and brand direction.
7. Do not invent product copy, delivery terms, return rules, stock, categories, or promotions. Confirm business content with existing data/policies.
8. Avoid unrelated backend/schema changes. Never trust client-sent prices or discounts. Never expose secrets or reset/drop a database.
9. Run `npm run lint` and `npm run build` if feasible, plus targeted flow checks. The current known lint baseline is 0 errors / 11 warnings; do not hide new warnings with broad disables.
10. Report: what was verified, what changed, screenshots or viewports checked, commands and exact results, and any remaining blockers. Do not state “frontend complete” unless all required flows and responsive/accessibility checks have actually passed.

## 7. Definition of done

The frontend improvement task is complete only when:

- Home, products, existing categories, product detail, search, cart, empty/full checkout, signup OTP, login, password recovery, account orders, order tracking, policies, and admin areas are checked at desktop and mobile sizes.
- Category/listing headings and filters match the actual page; query parameters, browser history, pagination, and empty/error/loading states work coherently.
- All visible links point to valid routes, or intentionally produce a helpful not-found state.
- Product/variant/cart/checkout state remains accurate and server-confirmed totals are clearly distinguished.
- Key overlays and forms work with keyboard and assistive technology basics.
- Existing visual identity is preserved while spacing, hierarchy, imagery, and responsive behavior are improved.
- Lint/build and relevant manual or automated checks have been run and reported honestly.

## 8. Copy-paste task prompt

> Read `FRONTEND_AI_IMPROVEMENT_BRIEF.md`, `CLAUDE_HANDOFF.md`, and `AGENTS.md`. Inspect the current git status and relevant code before editing; preserve all existing user changes. First verify the listed frontend findings against the current app. Audit the existing W-Style frontend and implement focused improvements, prioritizing functional route/catalog consistency, collection-specific context, accurate loading/empty/error states, responsive usability, accessibility, and performance. Preserve the current warm cream/black/red editorial brand, real database-backed product data, API contracts, and server-authoritative checkout/account behavior. Do not rebuild the site from scratch, add mock data, invent policies/products, expose secrets, or make unrelated backend/schema changes. Follow the installed Next.js 16 docs. Check desktop and mobile layouts if browser tools are available, run `npm run lint` and `npm run build` when feasible, and report exact changes, checks, and remaining work. Do not claim completion for any flow you could not verify.