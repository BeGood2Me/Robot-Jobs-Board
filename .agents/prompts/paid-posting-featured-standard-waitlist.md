# Build: Featured cap (5) + Standard paid posts + Featured waitlist

Use this document as the full implementation prompt. Do not start coding until you have read the grounding files listed below.

## Goal

Keep the **“only 5 featured spots”** limit truthful on the homepage and at checkout, and add an **uncapped Standard** paid job post so the board can grow toward a fully paid model—without breaking live Featured checkout or any active Featured listing (e.g. Welo).

## Grounding — read first

Read and follow existing patterns in:

- `apps/web/src/lib/featured-plans.ts` — Featured 30/60/90 days and Stripe price env keys
- `apps/web/src/lib/featured-slots.ts` — cap counting today (`FeaturedBoost`)
- `packages/snapshot/src/featured-placement.ts` — `HOMEPAGE_FEATURED_CAP` and homepage slice
- `apps/web/src/lib/publish-paid-listing.ts` — publish idempotency, boosts, direct jobs
- `apps/web/src/app/api/checkout/featured/route.ts` — new post-a-job checkout
- `apps/web/src/app/api/checkout/feature-existing/route.ts` — Feature an ATS job
- `apps/web/src/app/api/stripe/webhook/route.ts` — fulfillment entrypoint
- `apps/web/src/lib/featured-overlay.ts` — how pins appear on the public board
- `apps/web/src/components/post-a-job-form.tsx`, `apps/web/src/app/post-a-job/page.tsx`
- `packages/db/prisma/schema.prisma` — `PaidListing`, `FeaturedBoost`, `Job`
- Snapshot export carry-forward for `sourceSystem: 'direct'` in `packages/snapshot/src/export-from-feeds.ts`

**Architecture constraints (non-negotiable):**

- Daily board / ingest stays **GitHub snapshot**; do **not** move ingest onto Neon.
- **Neon** is for paid commerce: `PaidListing`, `FeaturedBoost`, waitlist, standard paid posts.
- Keep Featured overlay and Stripe checkout/webhook **enabled**; do not disable overlay to save CPU.
- Paid direct jobs must continue to appear on the public board via existing snapshot overlay / carry-forward paths.

## Products and pricing

### Featured (unchanged behavior, stricter cap enforcement)

- Plans: **30 / 60 / 90 days** at existing prices (**$149 / $279 / $399** cent amounts in `featured-plans.ts`).
- Pinned at top of board (homepage cap); **hard cap of 5 active featured pins** at once.
- Keep existing Stripe Price IDs and env vars (`STRIPE_FEATURED_30_PRICE_ID`, legacy `STRIPE_FEATURED_PRICE_ID`, `_60_`, `_90_`).
- **Extensions** for a job **already** occupying a featured slot must **not** consume an additional slot.
- **Post-a-job** and **feature-existing** share the **same** slot pool.

### Standard (new)

- Price: **`STANDARD_PRICE`** (config, cents)—create a **new** Stripe Product/Price.
- **No cap**; appears in the normal feed sorted by date like other jobs (not homepage-pinned).
- Listing duration: **`STANDARD_DURATION_DAYS`** in config (single TTL, not 60/90 tiers unless you explicitly add them later).

### Config file

Put in **one shared module** (usable from `apps/web` and `@robot-jobs-board/snapshot`):

- `HOMEPAGE_FEATURED_CAP` (default 5)
- Featured plan table or re-export from `featured-plans.ts` (do not duplicate prices in logic)
- `STANDARD_PRICE_CENTS`, `STANDARD_DURATION_DAYS`
- Stripe env key names for standard + featured

Changing cap, durations, or prices must not require hunting through business logic.

## Cap semantics

- **Count toward cap:** rows in `FeaturedBoost` with `featuredUntil > now`.
- **Checkout:** keep a **preflight** check (`assertHomepageFeaturedSlotAvailable`) for UX.
- **Authoritative enforcement:** inside **`publishPaidListing`** (webhook + success page) in a **DB transaction** with row locking or equivalent so two concurrent payments cannot create a 6th active boost.
- **Homepage display:** keep overlay slice consistent with the same cap constant.

## When all 5 featured slots are taken

### UI (post-a-job)

- Show live **“X of 5 featured spots left”** from server data—never hard-coded.
- When `full`:
  - Featured path copy: **“All 5 featured spots are taken. Go live now as a standard post and get the next featured spot that opens.”**
  - Buyer still selects their **Featured plan** (30/60/90); checkout charges **that plan’s price**.
  - On successful payment: job goes **live immediately as Standard** (normal feed) and joins the **featured waitlist** (FIFO).
- **Standard** path when full: charge **`STANDARD_PRICE`**, live as standard **only** (no waitlist).

### Webhook (critical)

- If payment is for **featured intent** but the transactional cap claim **fails**, **do not** return 500 after charge:
  - Fulfill as **standard listing + waitlist** with the **purchased featured duration** stored for later promotion.
- **Never** insert a 6th `FeaturedBoost` when cap is full.

## Waitlist

- **FIFO** by payment completion time (`paidAt` on `PaidListing` or dedicated queue `queuedAt`).
- Store **durationDays / plan** from what they bought; on promotion apply **full featured duration starting at promotion time** (`featuredAt` / `featuredUntil` from promotion moment).
- **Promotion triggers:**
  - When a featured slot frees (expiry), and
  - **Backstop:** Vercel cron job (idempotent) to promote when boosts expire.
- Skip waitlisted jobs that are **closed, deleted, or inactive** before promotion; promote next in line.
- On promotion: revalidate featured surfaces (`revalidateFeaturedSurfaces` pattern).

## Live availability

- Expose real slot counts to the post-a-job flow (e.g. `GET /api/post-a-job/availability` or server component loader) returning `{ cap, used, available, full }`.
- Wire `PostAJobForm` (and optionally feature-existing UI) to this data.

## Admin

- Extend existing **protected** `/admin` auth.
- Simple view: **active featured boosts** (title, company, expiry), **waitlist in order**, **recent standard paid posts**.
- Optional v1 actions: cancel waitlist row; manual promote with cap guard.

## Notifications

- If there is no paid-listing email system today, **do not** add email in v1.
- **Structured logs:** purchase fulfilled (standard / featured / waitlisted) and promotion from waitlist to featured.
- Stripe customer receipt is sufficient for v1.

## Do not change

- Free ATS-imported listings, search, SEO/programmatic pages, JobPosting schema, job URL format (`/jobs/[id]/[slug]`), ingest/snapshot pipeline behavior for non-paid jobs.

## Implementation order (PRs)

Ship in roughly this order; each PR should be deployable without breaking current Featured checkout.

1. **Config + schema** — shared cap/prices; `PaidListing` tier/waitlist fields; waitlist table or queue model; migration.
2. **Availability API + UI** — “X of 5 left” / full messaging (copy only for waitlist until fulfillment exists).
3. **Transactional cap at publish** — fix race in `publishPaidListing`; extension does not consume new slot.
4. **Standard checkout** — new Stripe price, `POST /api/checkout/standard`, publish direct job without boost.
5. **Waitlist fulfillment** — when cap full + featured payment → standard live + enqueue; metadata on checkout/session.
6. **Promotion** — on expiry + cron backstop; skip dead jobs.
7. **Admin** — boosts, waitlist, standard posts.
8. **Logging** — purchase + promotion events.
9. **Polish** — post-a-job / feature-existing copy, analytics events, homepage pricing line.

Minimum viable revenue before advertising waitlist: **1 → 3 → 4** (truthful cap + standard when featured is blocked).

## Deliverables when done

1. **List every file changed** (grouped by area: schema, checkout, webhook, UI, cron, admin, config).
2. **Env vars / Stripe setup:**
   - New `STRIPE_STANDARD_PRICE_ID`
   - Confirm existing featured price IDs unchanged
   - Any cron secret for promotion job
3. **How to test** (manual + any automated tests added):

| Case | Expected |
|------|----------|
| Under 5 boosts | Featured purchase → pinned; Standard → feed only, not pinned |
| Exactly 5 boosts | Sixth **featured** payment → standard live + waitlist position; Standard → standard only |
| Race for last slot | Two concurrent featured checkouts → exactly one new boost, one waitlist+standard; boost count never 6 |
| Waitlist promotion | Boost expires → oldest eligible waitlisted job promoted with correct 30/60/90 duration from purchase |
| Closed waitlisted job | Promotion skips to next |
| Extension | Extend job already in top 5 → no extra slot consumed |
| Feature-existing | Same cap / waitlist / standard rules as post-a-job |
| Regression | ATS jobs, URLs, schema, ingest unchanged |

## Success criteria

- Marketing and UI never claim an open featured spot when five are active.
- Paying customers always get a live listing after successful payment (featured, standard, or standard+waitlist).
- Welo and existing featured listings keep working through deploys.