# Gulsaga Hospitality — Final Redesign & Retirement Checklist

Working document aligned to the **Antigravity implementation brief** (replaces previous marketplace brief).

## 1. Product Decision
Two clear paths from the first screen:
1. **Find a stay**: Choose destination or property, dates, and per-room guests once, compare up to 4 hotels with **Show differences only**, view property details, and enquire directly via `/contact` (`POST /api/public/enquiry`).
2. **Explore membership**: Understand benefits, compare existing plans (`Premium`, `Platinum`, `Elite`, `Custom`), apply with strict `?plan=` validation, or sign in to the member dashboard.

**Travel Agent product retired** across public UI, preview mode, auth, admin, member dashboard, and active backend API mounts (`410 FEATURE_RETIRED`), while preserving historical DB tables, migrations, hotel partners, memberships, Customer/Member, Hotel Partner, Admin, and Super Admin roles.

## 2. Five Official Reference Websites Studied (2026-12-29)
All 5 official sites loaded (HTTP 200) and inspected on desktop (`1440×900`) and mobile (`390×844`) without submitting forms or bookings:
- **Taj Hotels** (`tajhotels.com/en-in`): Clean hotel/destination-first header with `Membership` positioned with restrained gold accent; generous breathing room around hero photography and headings.
- **Oberoi Hotels & Resorts** (`oberoihotels.com`): Floating white booking bar overlapping hero bottom edge with progressive-disclosure room-by-room occupancy controls (`Edit`, `+ Add Room`, `Confirm`).
- **Club Mahindra** (`clubmahindra.com`): Aligned tier comparison cards, side-by-side value comparison table, and direct `Member login` route.
- **Sterling Holidays** (`sterlingholidays.com`): Stays priority with clearly separated Art Residencies & Destination Weddings pillars; strict mobile non-overlapping overlay discipline.
- **Neemrana Hotels** (`neemranahotels.com`): Regional/heritage storytelling in stay cards paired with direct-enquiry trust cues.

## 3. Preserved Inventory & Retired Paths
- **Default Resorts (all 5 preserved)**:
  1. `palace-belvedere` — The Palace Belvedere (`Luxury Stay`, `Mountain View`)
  2. `raht-aashyana` — Raht Aashyana (`Beachfront`, `Private Villas`)
  3. `juna-mahal` — Juna Mahal (`Heritage Stay`, `Royal Experience`)
  4. `manuallaya` — Manuallaya (`Hill Retreat`, `Nature Trails`)
  5. `kumarakom-lake-resort` — Kumarakom Lake Resort (`Lakeside Stay`, `Wellness & Spa`)
- **Default Membership Plans (all 4 preserved)**: `premium` (₹2,00,000 / 5Y), `platinum` (₹3,50,000 / 5Y, Most Popular), `elite` (₹5,00,000 / 5Y), `custom` (enquiry-only).
  - *Commercial conflict flagged for owner review*: Tier prices vs separate legacy `₹5,50,000` instalment schedule, and travel credits vs conditional 50% refund after 61 months (first 100 members). Disclosed honestly on `/membership`.
- **Retired Travel Agent Paths**:
  - Frontend routes: `/travel-agent` and `/travel-quotes` show helpful retired-service pages (`noindex, nofollow`).
  - `/compare?kind=agents` (and `?kind=packages`) normalize safely to `kind=hotels` and strip obsolete `offerId`/`agentId`.
  - `/dashboard-preview` shows **4 roles only**: Customer / Member, Hotel Partner, Admin, Super Admin.
  - `/admin` removes `Travel marketplace` tab; `admin-accounts.tsx` removes `"travel"` checkbox; `member-dashboard.tsx` removes `Travel quotations` tab.
  - `login.tsx`, `auth-token.ts`, `require-auth.tsx` remove `"agent"` auth role.
  - Backend `app.js`: `/api/public/travel`, `/api/agent`, `/api/community/travel`, `/api/admin/travel` return `410 FEATURE_RETIRED`. Historical Prisma tables and migrations remain untouched.

## 4. Verification & Browser QA (2026-12-29)
- **Dependency & Lockfile (`npm ci`)**: **FIXED** — Root cause 1: interrupted install in original repo had orphaned `ocache@0.1.5` inside `node_modules/.nitro-ZN7aFWm4/node_modules/ocache` leaving `node_modules/nitro/node_modules/` empty (and breaking `eslint` via missing `json-schema-traverse`). Root cause 2: `npm@11.6.2` failed `npm ci` with `Missing: @emnapi/wasi-threads@1.2.3 from lock file` because `@tailwindcss/oxide-wasm32-wasi`'s bundled `@emnapi/core@1.11.3` required hoisting it to root. Added exact registry entry `node_modules/@emnapi/wasi-threads@1.2.3` to `package-lock.json` (no package upgrades); verified **fresh `npm ci` (`FIXED_CI_EXIT=0`, 518 packages, native `node_modules/nitro/node_modules/ocache@0.1.5`) + `npm run build` (`FIXED_CI_BUILD_EXIT=0`)**.
- **Production SSR vs Presentation HTML Separation**: **FIXED** — Moved private preview HTML from `index.html` to `presentation.html` (renamed to `preview-dist/index.html` via `closeBundle` in `vite.presentation.config.ts`) and removed root `index.html`. Added `import "./hotel-home.css"` to `src/presentation-preview.tsx`. Added `robots: "noindex, nofollow"` to `/login`, `/admin`, and `/dashboard`.
  - Verified live SSR server (`node .output/server/index.mjs` on port `3199`):
    - Public routes (`/`, `/compare`, `/membership`, `/destinations`, `/resorts`, `/resorts/juna-mahal`, `/experiences`, `/network`, `/about`, `/contact`, `/support`, `/faqs`, `/policies`) → HTTP `200`, unique `<title>` & `<meta name="description">`, **indexable** (Home `/` rendered `25,135` bytes including SSR `<h1>Where will you wake up?</h1>`).
    - Private/auth/retired routes (`/login`, `/admin`, `/dashboard`, `/partner`, `/travel-agent`, `/travel-quotes`) → HTTP `200`, **`noindex`**.
- **TypeScript (`tsc --noEmit`)**: **PASS** (`0` errors)
- **ESLint + Prettier (19 modified frontend files)**: **PASS** (`CLEAN_LINT_EXIT=0`, `0` errors, `0` warnings after fixing 3 `react-hooks/exhaustive-deps` warnings in `travel-compare.tsx`)
- **Frontend tests (`vitest`)**: **PASS** — 6 test files, **37/37 passed**
- **Backend tests (`node --test`)**: **PASS** — 46 tests, **44 passed, 0 failed, 2 skipped** (MySQL integration tests)
- **Live Backend Connectivity (`http://localhost:4000`, `MySQL80` Running)**:
  - `GET /api/health` → `200 {"status":"ok"}`
  - CORS exact allowlist: `localhost:8080`, `localhost:8081`, `127.0.0.1:8080`, `127.0.0.1:8081` allowed; `4173` & `3000` rejected with `403`.
  - `GET /api/public/site-content` → `200 {"content":{}}`
  - `GET /api/public/partner-properties` → `200 {"rows":[]}`
  - `GET /api/public/hospitality` → `200` (all hospitality collections currently empty `[]`; `settings` holds older Gulsaga tech copy + `aboutImageId` `1b96c068-0af5-4358-9cdb-fe8f0fc907bb` returning **`404`** from `/api/public/media/:id`).
  - `GET /api/public/policies` → `200` (`privacy` v1, `terms` v1)
  - `GET /api/public/hotel-availability` → `200` (`rows: []`, `currency: "INR"`)
  - `GET /api/community/experiences` → `200`
  - `GET /api/auth/csrf` → `200` (`hasToken=True`), invalid `POST /api/public/enquiry` → `400`
  - Retired Travel Agent APIs: `/api/public/travel/agents` `410`, `/api/public/travel/offers` `410`, `/api/agent/me` `410`, `/api/community/travel/quotes` `410`, `/api/admin/travel/overview` `401`.
- **6-Width Responsive Browser QA (`http://127.0.0.1:4173`)**:
  - `360px`, `390px`, `1024px`, `1440px`, `1920px`: **PASS** on `/` and `/membership`.
  - `768px` Home: caught `7.8px` horizontal overflow on 4th column of `.hotel-home-destination-grid` → **FIXED** (`@media (max-width: 980px)` switches grid to 2 columns).
  - All 4 previous polish fixes **VERIFIED PASS**: mobile `/membership` hero overlap gone, footer WhatsApp icon dark navy `#061c2b`, `#choose-plan` scroll offset clean (`110px` below header), mobile `"Most Popular"` badge single line.
  - Note: `http://localhost:8080` timed out in the browser sandbox (`OP_TIMEOUT` / `net::ERR_ABORTED`), though `::` port `8080` showed `Listen`.

## 5. Phase 4 — Database Integration, Media Audit & Full-Stack Verification (2026-12-29)

### Frontend Port 8080 Diagnosis
- **Root cause**: Windows system/host process `AgentService.exe` (PID `4252`) holds `::` port `8080` and never responds to HTTP (`http://localhost:8080`, `http://127.0.0.1:8080`, `http://[::1]:8080` all time out).
- **Resolution**: `scripts/dev-stack.js` already defaults the Vite dev server to port **`8081`**, which IS explicitly allowlisted in `backend/src/config.js` (`8080–8090` in development). Live full-stack Vite runs cleanly at **`http://127.0.0.1:8081/`** connected to **`http://localhost:4000/api`**.

### Read-Only MySQL Audit (`gulsaga` database — untouched)
- **73 tables** present; **13/13 Prisma migrations applied** (`finished=true`, `rolledBack=false`), including `202612280003_hospitality` and `202612280004_operational_tables`.
- **Empty hospitality & portal collections (`0` rows)**: `resorts`, `destinations`, `plans`, `plan_features`, `benefits`, `steps`, `faqs`, `stats`, `testimonials`, `themes`, `network_partners`, `experience_catalog`, `contact_channels`, `site_links`, `site_content`, `content_revisions`, `collection_changes`, `communityuser`, `membershipapplication`, `membershipcoupon`, `partner_users`, `partner_profiles`, `partner_items`, `partner_rooms`, `room_inventory`, `partner_bookings`, `partner_enquiries`, `partner_change_requests`, `memberexperience`, `member_backs`, `travelagent`, `traveloffer`, `travelquote`, `travelaudit`.
- **Non-empty tables**: `experiencecategory` (8), `legal_policies` (2 — `privacy` v1 `128`B, `terms` v1 `145`B, no PDFs), `adminuser` (1 `SUPER_ADMIN`), `employee` (1), `project` (4), `service` (5), `blogpost` (3), `teammember` (2 — placeholders `"xyz"` / `"abc"`), `sitesetting` (12), `sociallink` (1), `uploadedfile` (18), `contactsubmission` (1), `jobposting` (1), `jobapplication` (1), `auditlog` (103), `emailnotification` (11).

### Missing Media Root Cause (`404` on `/api/public/media/:id`)
- Out of **18** rows in `uploadedfile`, **14 files are missing from `backend/private-storage/` on disk** (`disk=false`). Only **4** `.webp` files exist on disk (`0a269fb4` Gulsaga Hospitality, `7fdfb7e5` ArtBuyClick, `8397da57` KPCT Foundation, `ee672d36` FinLitFirm).
- `aboutImageId: "1b96c068-0af5-4358-9cdb-fe8f0fc907bb"` (`storageKey=0b35a3fb-9e8c-4848-b87f-f75796bf4b05.webp`, `published=true`) returns `404` solely because the file is absent on disk (`ENOENT`).
- **Good news**: The redesigned frontend (`src/lib/home-content.tsx`) fetches only `public/partner-properties` and `public/hospitality` (`collections`), NOT legacy `sitesetting`, so the missing media ID and outdated tech-company text do NOT render or throw 404s on the live website.

### Outdated Tech-Company Content (Proposal Only — Live DB NOT Modified)
The existing `gulsaga` database contains legacy tech-agency copy in `sitesetting` (`12` keys), `service` (`5` rows), `blogpost` (`3` rows), `teammember` (`"xyz"` / `"abc"`), and `sociallink` (personal LinkedIn URL). **Proposed hospitality replacement (awaiting owner approval before applying to live DB)**:
| Key | Current Legacy DB Value (Tech Agency) | Proposed Gulsaga Hospitality Replacement |
|---|---|---|
| `heroHeadline` | `Empowering Businesses Through Technology, Strategy & Innovation` | `Where will you wake up?` |
| `heroDescription` | `Gulsaga brings together technology, digital solutions…` | `Compare hotels and resorts across India. Ask us about your dates.` |
| `aboutHeadline` | `A Vision for Digital Growth and Innovation` | `Curated Indian Hospitality` |
| `aboutContent` | `Gulsaga is focused on bringing together technology…` | `Gulsaga Hospitality connects families with heritage palaces, hill retreats, lakeside resorts and private villas across India.` |
| `aboutMission` | `Our mission is to help businesses move forward…` | `To make family holiday planning transparent, calm and trustworthy across India.` |
| `aboutVision` | `Our vision is to build a connected digital ecosystem…` | `A curated collection of authentic Indian stays, art residencies and celebrations.` |
| `aboutWhatWeDo` | `Gulsaga focuses on digital solutions, web and app dev…` | `Direct stay comparisons, verified property enquiries, holiday membership and curated experiences.` |
| `footerText` | `Gulsaga — Technology, Digital Solutions & Business Innovation…` | `Gulsaga Hospitality — Thoughtful stays, art residencies and destination weddings across India.` |
| `ctaText` | `Let's Build Something Great` | `Search stays` |
| `contactEmail` / `verifiedMobile` | Legacy personal contact details | Replace with official approved Gulsaga Hospitality contact details |
| `aboutImageId` | `1b96c068-...` (missing on disk → 404) | Upload approved hospitality photo via Admin Media or clear to bundled default |
| `teammember` | `xyz` (Founder), `abc` (Co-Founder) | Replace with real leadership names/bios or unpublish |

### Schema-Gap & Additive Migration Proposals (Review Before Applying)
1. **Zod vs MySQL `network_partners.website`**: Fixed in `backend/src/hospitality-data.js` (`max(300)` matching `VARCHAR(300)`). If URLs >300 chars are ever needed, propose additive migration:
   ```sql
   ALTER TABLE `network_partners` MODIFY `website` VARCHAR(600) NULL;
   ```
2. **Prisma vs Knex Table Alignment**: Raw SQL tables (`resorts`, `partner_profiles`, `partner_items`, `network_partners`, `experience_catalog`, `partner_rooms`, `room_inventory`, `partner_bookings`, `partner_users`, `site_content`, `content_revisions`, `collection_changes`, `legal_policies`, `policy_acceptances`, `member_backs`) exist in migrations `202611100001`–`202612280004` and work cleanly on fresh DB deploy, but are omitted from `backend/prisma/schema.prisma` (so `prisma db pull` / model typing does not include them). Keep migrations immutable; consider documenting Knex-owned tables explicitly or adding read-only documentation models only if adopting Prisma for them.
3. **Production Media Validation Hardening**: `validateImage()` in `backend/src/app.js` verifies `uploadedFile` DB row exists and `published=true`, not physical disk presence. Add a scheduled integrity check before production launch.
4. **Retired `'travel'` Admin Permission Removed**: Removed `'travel'` from `POST /api/admin/admins` and `PUT /api/admin/admins/:id` Zod enums in `backend/src/app.js` so new admins cannot be granted retired Travel Agent permissions.

### Isolated Disposable MySQL Verification (`gulsaga_verify_phase4`)
- **Fresh Migration Deploy (`prisma migrate deploy`)**: **PASS** (`13/13` migrations applied on empty MySQL 8 DB, `MIGRATE_EXIT=0`).
- **2 Previously Skipped MySQL Integration Tests (`RUN_DB_TESTS=1 RUN_CMS_TESTS=1`)**: **PASS** (`tests 2, pass 2, fail 0, skipped 0, TESTS_EXIT=0`).
- **Phase 4 4-Role E2E Suite (`verify-phase4-isolated.mjs`)**: **14/14 PASS** covering Super Admin login, Admin media upload & WebP serving, homepage CMS edit/public read/revision/restore (`v1->v2->restore(v3)`), `network_partners` website `max(300)` guard, hospitality CRUD (5 resorts, 4 destinations, 4 plans, 4 features), Admin vs Super Admin RBAC (`403` vs `200`), Hotel Partner room/inventory/booking hold/stop-sell rejection/cross-property `403` isolation/change-request approval, `/api/public/hotel-availability` (`ok=₹30000`, `childTotal=null`, `stop=false`, `unknown=null`, `empty=0`), public hotel enquiry (`GUL-ENQ-...`), Member coupon (`10%`) + application + Admin activation (`GHPM30192`), dashboard stats & ops APIs, Travel Agent retirement (`410`/`403`/`410`), and live `partner-properties`.
- **Backend Unit Tests (`npm test`)**: **46 tests — 44 passed, 0 failed, 2 skipped** (real MySQL ones verified above).

### Live Full-Stack Browser QA (`http://127.0.0.1:8081/` → `http://localhost:4000/api`)
- **Responsive Overflow**: **PASS** at `1440×900`, **`768×1024` (2-column destination grid confirmed fixed)**, and `390×844`.
- **8 Routes Checked**: `/`, `/compare` (5 stays, filters working), `/membership` (4 tiers + compare table), `/about` (zero 404 images, zero tech-company text rendered), `/contact`, `/resorts/juna-mahal`, `/login` (no Travel Agent option), `/policies` (live `Terms & Conditions` + `Privacy Policy` from MySQL). **0 console errors, 0 CORS/403/404/500 errors, 0 `/api/public/travel/*` requests.**
- **Micro-Polish Applied**:
  - `src/hotel-home.css`: Added `white-space: nowrap` & `flex-shrink: 0` on `.gs-member-strip-actions` so `"Compare plans →"` stays single-line on desktop.
  - `src/resorts.css`: Added `display: inline-flex; align-items: center; gap: 6px; white-space: nowrap` on `.resort-detail-breadcrumb a` so `"← Back to results"` stays single-line.

## 6. Phase 5 — Complete Hospitality Data, Safe Importer & CMS Validation (2026-12-29)

### Safe, Idempotent Import Script (`backend/scripts/import-hospitality-demo.mjs`)
- Defaults to `--dry-run` (read-only); requires `--apply` to write; optional `--seed-roles` creates disposable test accounts for all 4 roles.
- **Strict safety guards**: Refuses non-local hosts and refuses any DB name not matching `gulsaga_verify_*` (never touches `gulsaga` or production DB).
- **Insert-only duplicate prevention**: Skips existing records by `slug`/`code`/natural key — zero overwrites.
- **Honest sample data**: `[SAMPLE]` labels throughout, `stars: null`, `verified: false` on all sample `network_partners`, **`0` fabricated testimonials**, no commercial guarantees.
- **Rollback**: `DROP DATABASE \`gulsaga_verify_phase5\`;`
- **Verified sequence on `gulsaga_verify_phase5`**:
  1. `prisma migrate deploy`: **13/13** migrations applied on fresh DB.
  2. `--dry-run`: Listed all intended inserts, wrote **0** rows.
  3. `--apply --seed-roles`: Inserted **5 destinations** (`uttarakhand`, `goa`, `rajasthan`, `himachal`, `kerala`), **4 themes**, **5 resorts** (all 5 preserved IDs), **10 rooms** with realistic amenities & `baseRate`, **140 availability calendar rows (`10×14`)** (open + stop-sell + unconfigured dates), **15 gallery images**, **4 membership plans** (`premium`, `platinum`, `elite`, `custom`), **17 plan features**, **6 benefits**, **4 steps**, **6 FAQs**, **5 contact channels**, **8 site links**, **3 stats**, **6 experiences** (Experiences, Art Residencies, Destination Weddings), **2 sample unverified `network_partners`**, **2 legal policy drafts**, and **0 testimonials**.
  4. Second `--apply` re-run: **`inserted: {}`**, **100% skipped existing** (idempotency proven).

### Missing Media Reconciliation (14 Missing Files from `gulsaga`)
- `backend/private-storage/` holds only **4** `.webp` files (`70319255...` Gulsaga Hospitality, `8ac7224c...` KPCT Foundation, `a5ced10e...` ArtBuyClick, `cd8ca5f6...` FinLitFirm).
- **None of the 14 missing `uploadedfile` UUID files exist anywhere else in the repo** — all 14 are legacy tech-company uploads (7 duplicate copies of `Gulsaga_ Empowering Business Through Technology.png`, 3 blog images, 2 placeholder team photos `xyz`/`abc`, 1 PDF resume). Zero hospitality property photos were lost; all hospitality assets live safely under `src/assets/`.
- **Recommendation**: Restore from original server backup if needed for legacy blog/tech entries, or replace with approved hospitality imagery uploaded via Admin Media Library.

### Code Upgrades for Live DB-to-Frontend Sync, Admin CMS & Production Honesty
- **`backend/src/partner-profile.js`**: `getPublicPartnerProperties()` now returns `baseRate: room.base_rate`.
- **`src/lib/resort-data.ts` & `src/lib/partner-live.ts`**: Carry `baseRate` on `ResortRoom`, extend `PublicCollections` with `plans`/`plan_features`, add `mergePlans()`. Verified by new unit tests in `src/test/partner-live.test.ts` (all 5 existing resorts preserved when 1st DB record is added; matching slugs update cleanly without duplicates).
- **`src/lib/home-content.tsx`**: Exposes `catalogueSource`, `plansSource`, and live-merged `membershipPlans`.
- **`src/routes/resorts.$resortId.tsx`**: Displays indicative live DB `baseRate` (`₹X,XXX / night · indicative, taxes extra`) on rooms when present.
- **`src/routes/membership.tsx` & `src/components/travel-compare.tsx`**: Consume live DB `membershipPlans` and display explicit `.gs-sample-notice` banners in non-preview mode when DB collections are empty (never pretending fallback defaults are verified live inventory).
- **`src/components/live-content-manager.tsx` & `src/routes/admin.tsx`**: Added all **8 missing DB collections** (`plans`, `plan_features`, `benefits`, `steps`, `faqs`, `stats`, `testimonials`, `themes`), updated image field hints to accept `/api/public/media/...`, **fixed stale-row flash bug** when switching tabs by adding explicit `key="..."` props on every `<LiveContentManager>` and clearing `rows` on collection change.
- **`src/hotel-home.css`**: Forced single-line flex layout on `.gs-member-strip-actions .gs-navy-btn` (`Compare plans →` verified single-line `height: 28px`).

### DB-to-Frontend Live Synchronization Verified (`http://127.0.0.1:4005/api` + `http://127.0.0.1:8082/`)
- Resort name: `Juna Mahal` → `Juna Mahal (Live Sync)` (`200 OK`, synced, restored).
- Resort image: swapped WebP `/api/public/media/...` URL (`200 OK`, synced, restored).
- Room rate: `Royal Courtyard Room` `baseRate` `14500` → `15900` (`200 OK`, synced, restored).
- Membership plan: `Platinum` (`350000`) → `Platinum (Live Sync)` (`365000`) (`200 OK`, synced, restored).
- WebP media check: **`ok=11 bad=0 unique=11`** (HTTP `200`, `image/webp`).
- Availability contract: `OPEN` (`true`, `₹29,000`), `STOP_SELL` (`false`, `null`), `UNKNOWN` (`null`, `"Calendar not confirmed"`).

### Phase 5 Screenshots & Live Full-Stack Verification (`http://127.0.0.1:8082/`)
- Public desktop (`1440×900`): `/`, `/compare` (5 DB stays, no sample banner), `/resorts/juna-mahal` (live room rates + WebP gallery + single-line breadcrumb), `/membership` (4 DB plans + features, no fallback banner), `/experiences`, `/network` (sample unverified entries), `/destinations` (all 5 destinations).
- Public mobile (`390×844`): `/`, `/compare`, `/membership` — **zero horizontal overflow**.
- **All 4 real role dashboards verified & screenshotted** (isolated `gulsaga_verify_phase5` DB, zero Travel Agent UI, zero console/4xx/5xx errors):
  - **Customer / Member** (`member@phase5.local`): active `Platinum`, `GHP5DEMO1` digital QR card.
  - **Hotel Partner** (`partner@phase5.local`): `Juna Mahal` rooms (`₹14,500` / `₹22,800`), sample Wedding enquiry.
  - **Admin** (`admin@phase5.local`): live MySQL metrics (`1` user, `1` active member, `5` resorts, `5` destinations).
  - **Super Admin** (`superadmin@phase5.local`): live overview + `Resorts & Properties` + `Membership` CMS tabs (`Premium`, `Platinum`, `Elite`, `Custom` verified clean after `key` fix).

## 8. Phase 6 — Cross-Page Consistency, P0/P1/P2 Fixes & Evidence (2026-12-29)

### Isolated Environment & Safety Confirmation
- **Node**: `v24.13.0` · **npm**: `11.6.2` · **Repo state**: `NOT_A_GIT_REPO` (all existing files preserved).
- **Fresh isolated MySQL DB**: `gulsaga_verify_phase6_20261229a` on `127.0.0.1:3306` (`SELECT DATABASE()` verified new before create/migrate/seed).
- **Isolated storage**: `scratch/phase6-storage`.
- **Isolated ports**: Backend `http://127.0.0.1:4006/api` · Frontend `http://127.0.0.1:8083/`.
- **Original DBs & stacks untouched**: `gulsaga`, `gulsaga_verify_phase5`, `8081/4000`, `8082/4005`, `4173`, and `.env` were NOT modified. No DB dropped, no real email/WhatsApp/OTP/payment sent.
- **Importers & DB tests on `gulsaga_verify_phase6_20261229a`**:
  - `prisma migrate deploy`: **13/13** applied (`EXIT=0`).
  - `import-hospitality-demo.mjs --dry-run`: `EXIT=0` (0 writes).
  - `import-hospitality-demo.mjs --apply --seed-roles`: `EXIT=0` (5 destinations, 5 resorts, 10 rooms, 15 gallery images, 140 calendar rows, 4 plans, 17 plan features, 6 benefits, 4 steps, 6 FAQs, 6 experiences, 2 unverified sample partners, 0 testimonials).
  - `import-hospitality-demo.mjs --apply` (idempotency re-run): `EXIT=0` (`inserted: {}`).
  - Real MySQL integration tests (`RUN_DB_TESTS=1 RUN_CMS_TESTS=1`): **2/2 PASS, 0 skipped (`EXIT=0`)**.

### P0/P1/P2 Fixes Applied (Root Cause → Fix → Verified)
1. **Member Dashboard (`src/components/member-dashboard.tsx`)**: Removed hardcoded `PRIVILEGE` / `₹5,50,000 + GST` / `"50% Back"` / `"25 destinations"` / `"5 annual holidays"` / `"first 100"` defaults. Now shows actual tier (`Platinum`), separated **Email verification / Application status / Plan tier / Term / Valid till / Contracted fee / Agreement linkage / QR pass eligibility**, neutral `"Agreement & Credits Ledger"`, real plan features, and QR guarded strictly behind `active && membership?.memberCode`.
2. **Membership Page (`src/routes/membership.tsx`)**: Suppressed competing legacy `₹5,50,000 + GST` instalment schedule and `50% Back` / `first 100` promotional card pending owner approval. Keeps all 4 plans (`Premium`, `Platinum`, `Elite`, `Custom`), `"Compare holiday memberships"`, `"Request plan details"` CTA, and honest terms notice (also cleaned remaining `eligibility` line).
3. **Membership Application (`src/routes/membership_.join.tsx`)**: Consumes live `membershipPlans` from DB/CMS and lists **all 5 destinations** (including `Kerala`).
4. **Search Results & Listings (`src/components/travel-compare.tsx`)**: Added `isSampleListing()` & `isEligibleVerifiedPartner()` so `[SAMPLE]` rows NEVER display `"Verified partner"` (show `"Sample listing"` instead). Added `canonicalAmenity()` deduping `Heater`/`Heating` across both filter checkboxes AND card chips. Blank dates show `"Add dates for availability"` (not `"3 nights"`). Single clean price state: `"Rate on request"`.
5. **Category Deep Links (`src/routes/experiences.index.tsx`, `src/components/experience-platform.tsx`)**: Wired `?category=` URL search param with distinct **Art Residencies** & **Destination Weddings** programme hero + enquiry CTA even when story count is `0`. Hides `"Watch Stories"` when no stories exist.
6. **Structured Legacy Enquiries (`src/routes/contact.tsx`)**: Added `?category=` param and exact legacy phrase mapping (`"art residency enquiry"` → `art-residency`, `"destination wedding enquiry"` → `destination-weddings`) preserving real hotel names as `Property:` and using neutral default on generic visits.
7. **Our Network (`src/routes/network.tsx`)**: Replaced hardcoded `"21+"` brand claim with honest preview count excluding sample entries.
8. **Policies Hub (`src/routes/policies.tsx`)**: Added `Cancellation & Refunds` tab alongside `Terms & Conditions` and `Privacy Policy`.
9. **Partner Portal Honesty (`src/components/partner-rooms.tsx`, `src/components/partner-availability.tsx`)**: Fixed misleading copy — explains active rooms & base rates are public (internal counts/notes private) and unconfigured calendar dates show `"Calendar not confirmed"`.
10. **Button Contrast (`src/components/ui/button.tsx`, `src/information.css`, `src/resorts.css`)**: Added `data-slot="button"` to `<Button>` and high-contrast `#fcf8f1` on `#0b2339` rules fixing invisible dark-on-dark CTAs on `/support` (`"Send an enquiry"`), `/faqs` (`"Still need help?"`), and `/resorts/juna-mahal` (`"Send enquiry"`).
11. **Additional P1/P2 Fixes**: Moved **Rooms & suites** above `DestinationPitch` on `/resorts/$resortId`, fixed `"From on request / night"` → `"Rate on request"` on `/destinations/$destinationId`, hid `"XY" / "Founder portrait"` placeholder on `/about`, shortened `/hotels` placeholder to `"City, region or hotel"`, fixed `/reset-password` missing-token screen (`"Request a new link"`), started `/experiences/share` ratings unset (`0`), renamed Partner Registration CTA to `"Open email draft"`, and added `Plan #` / `₹` price prefixes in Super Admin Membership CMS (`src/components/live-content-manager.tsx`).

### Test & Verification Matrix
| Check | Command / Target | Exit | Result |
|---|---|---|---|
| TypeScript | `npx.cmd tsc --noEmit` | `0` | **PASS** (0 errors) |
| Frontend Vitest | `npm.cmd test` (incl. `room-guests.test.tsx` retry) | `0` | **41/41 PASS** (7 test files) |
| Backend Unit Tests | `npm.cmd test` (`backend/`) | `0` | **44 PASS, 0 FAIL, 2 SKIP** (MySQL run below) |
| Real MySQL Integration | `gulsaga_verify_phase6_20261229a` | `0` | **2/2 PASS, 0 SKIP** |
| Presentation Build | `npx.cmd vite build --config vite.presentation.config.ts` | `0` | **PASS** (`5.76s`) |
| Production SSR Build | `npm.cmd run build` (Nitro) | `0` | **PASS** (`3.35s`, `.output/nitro.json`) |
| 6-Width Overflow (`/`) | `360, 390, 768, 1024, 1440, 1920px` | `0` | **6/6 PASS** (`0px` overflow) |
| Phase 6 CDP Assertions | `http://127.0.0.1:8083/` (`Gulsaga-Phase6-Visual-Review.pdf`) | `0` | **39 PASS, 2 note** (`first 100` cleaned post-run; `Partner login` passed earlier in `task-934`) |

### Owner Decision Sheet (Required Before Production Launch)
| Item | Unresolved Question | Current Safe Behaviour |
|---|---|---|
| Membership price schedule | Legacy `₹5,50,000 + GST` vs tier fees (`₹2L` / `₹3.5L` / `₹5L` / `Custom`) | Legacy schedule suppressed publicly; tier fees ask to confirm taxes on agreement |
| Refund vs travel credits | `"50% Back"` after 61 months (first 100 members) vs travel credits wording | Suppressed publicly; agreement ledger shows linked records only |
| `"25 destinations"` / `"5 annual holidays"` | Real destination count is currently 5 | Removed from Member dashboard defaults |
| Plan badge `"Most Popular"` | Commercial claim awaiting approval | Requires owner approval before public launch |
| Legal documents & versions | Privacy, Terms, Cancellation drafts (`bodyLen` ~130–145B in local DB, no PDFs) | Clearly marked draft; requires approved legal text + effective dates |
| Partner verification & logos | `network_partners` sample entries & brand logos | Marked `verified: false`; `"21+"` count removed |
| Real photography & founder | Exterior photos vs room interiors; founder name/portrait (`xyz`/`abc`) | Founder placeholder hidden; illustrative captions visible |
| External providers | Resend email, OpenWA WhatsApp, Razorpay payments & webhooks | Unverified (local stubs only) |

### Reversible Cleanup (Phase 6)
- Code edits stay in working tree for review.
- Isolated DB `gulsaga_verify_phase6_20261229a` retained intact (do NOT drop until owner confirms); when ready: `DROP DATABASE \`gulsaga_verify_phase6_20261229a\`;`.

## 9. Final Verdicts
- **Presentation preview (`4173`)**: Ready for review.
- **Full-Stack Phase 6 (`8083` + `4006` + `gulsaga_verify_phase6_20261229a`)**: **Verified & working** (visual review PDF: `Gulsaga-Phase6-Visual-Review.pdf`, `12.89 MB`).
- **Production Readiness**: **Not production-ready yet** — stop at local review pending Owner Decision Sheet sign-off, approved production data/media/legal docs, and live provider credentials.

## 10. Phase 6.1 — Full 41-Section × 6-Width Verification & Final Fixes

### Fixes Applied in Phase 6.1 Completion
| File | Issue Found & Fixed |
|---|---|
| `src/partner-dashboard.css` | Desktop `.partner-signout` button was white-on-white (dark-navy styling only existed under `@media (max-width: 860px)`). Added high-contrast `#fcf8f1` text, subtle border, and brass hover/focus-visible outline for desktop & mobile. |
| `src/admin-dashboard.css` | Admin sidebar `"Sign out"` overlapped `"Reviews & Ratings"` on desktop. Switched `.admin-sidebar` to a sticky `100vh` flex column with scrollable `.admin-sidebar-nav` (`flex: 1 1 auto; min-height: 0;`). Caught and fixed a mobile overflow regression (`360/390px: 642px`) by restoring `display: block; height: auto;` inside `@media (max-width: 680px)`. |
| `src/components/dashboard-overview.tsx` + `src/routes/admin.tsx` | Super Admin banner heading now shows `"Welcome, Super Admin"` when `role === "SUPER_ADMIN"` (matching the `"Super Admin Panel"` badge). |
| `src/lib/experience-api.ts` + `src/components/require-auth.tsx` | `apiRequest` now preserves HTTP `status` on thrown errors; `RequireAuth` only clears session tokens and redirects to `/login` on `401`/`403` (transient `429`/network failures show a retry prompt instead of logging out authenticated members on `/experiences/share` and `/experiences/dashboard`). |

### Phase 6.1 Verification Matrix (`gulsaga_verify_phase6_20261229a` on `8083` / `4006`)
| Check | Result |
|---|---|
| 41-Section × 6-Width Overflow (`360, 390, 768, 1024, 1440, 1920px`) | **246/246 PASS** (`0` overflow failures) |
| 41-Section State Assertions (41 Desktop + 41 Mobile) | **41/41 PASS** (`0` HTTP 429s in final re-capture) |
| 4-Role End-to-End Business Workflows (`verify-phase61-workflows.mjs`) | **26/26 PASS** (Stay + Wedding enquiries, Member + coupon, Partner cross-property `403`/rate sync/stop-sell `409`/3-room child age `0`, Admin RBAC `403`, Super Admin + retired `'travel'` `400` + 5 retired endpoints `410`) |
| TypeScript (`npx.cmd tsc --noEmit`) | **PASS (`TSC=0`)** |
| Fresh Phase 6.1 PDF | `Gulsaga-Phase6.1-Visual-Review.pdf` (`17.43 MB`, `%PDF-1.4`, 41 desktop + 41 mobile screenshots) |
| Original DB `gulsaga` & `gulsaga_verify_phase5` | Untouched |
| Travel Agent Module | Completely retired (UI, signup, APIs `410`, permission enum `400`, preview) |

### Remaining / Owner-Gated Items
- **Production Readiness**: **Not production-ready yet** — requires owner sign-off on the Owner Decision Sheet above (membership price schedule, refund vs travel credits, `"Most Popular"` badge, real legal text/PDFs, partner verification/logos, founder bio/portrait & interior photography, and live Resend/OpenWA/Razorpay credentials).
- **Reversible Cleanup**: `DROP DATABASE \`gulsaga_verify_phase6_20261229a\`;` when owner is done reviewing.
