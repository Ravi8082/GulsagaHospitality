# Gulsaga Hospitality — Phase 6.2.1 Final Checkpoint

- **Run ID**: `phase621_20261230a`
- **Fresh Isolated DB**: `gulsaga_verify_phase621_20261230a` (13/13 migrations, explicit `--db=` and `--storage=` flags; `gulsaga`, `gulsaga_verify_phase5`, `gulsaga_verify_phase6_20261229a`, `gulsaga_verify_phase62_20261230a` untouched)
- **Live Isolated Demo**: Frontend `http://127.0.0.1:8085/` (`task-1242`) · Backend API `http://127.0.0.1:4008` (`task-1241`)
- **Fresh Screenshots Folder**: `scratch/p621-shots/` (zero reuse of earlier screenshots)
- **Manifest**: `scratch/phase621-manifest.json` (`41` states, `82` screenshots, SHA-256 checksums, `docH`/`capH` height tracking, server-verified roles)
- **Final PDF**: `Gulsaga-Phase6.2.1-Visual-Review.pdf` (`19.47 MB`, `%PDF-1.4`)

## Root Causes Diagnosed & Fixed
| Area | Root Cause | Fix | Status |
|---|---|---|---|
| `16a` vs `17a` identical SHA-256 | In Phase 6.2, `grab("ADMIN")` matched inside `SUPER_ADMIN:` (no line anchor). No privilege escalation existed. | Line-anchored regex (`^\s*${label}:`) + server-verified RBAC check: `admin@phase5.local` → `role=ADMIN`, `/api/admin/admins HTTP 403`; `superadmin@phase5.local` → `role=SUPER_ADMIN`, `/api/admin/admins HTTP 200`. | **PASS** (`roleHashDistinct=true`, visually verified) |
| `01` Home loader + `Verified partner` on sample | `src/routes/index.tsx` checked `r.detail.verifiedPartner` directly instead of rejecting `[SAMPLE]`/`previewOnly`. | Added shared `isSamplePublicResort` / `isVerifiedPublicResort` in `src/lib/partner-live.ts` used by `index.tsx`, `resorts.$resortId.tsx`, and `travel-compare.tsx`. | **PASS** (visually verified: zero loader, `"Sample listing"` on all 3 featured cards) |
| `03` Populated Comparison | Earlier capture stopped at `0 of 4 stays selected`. | Clicked actual Compare buttons for `Juna Mahal` + `The Palace Belvedere`; captured populated side-by-side table showing differing location, stay style & amenities. | **PASS** (visually verified: `2 of 4 stays selected`) |
| `06` Membership `Most Popular` & `"no hidden charges"` | Seeded DB row had `badge: "Most Popular"`; page copy had `"no hidden charges"`. | Updated `src/routes/membership.tsx` to withhold unapproved `"Most Popular"` badge and replace `"no hidden charges"` with indicative fee / written-agreement wording. | **PASS** (visually verified) |
| `02` Empty dates showing `3 nights` | `src/components/travel-compare.tsx` lines 828/1010 and `src/components/travel-marketplace.tsx` line 16 printed `trip.nights` even when dates were unset. | Fixed both files to display `"Flexible dates"` (no `3 nights`) when dates are unset. | **Fixed post-capture** (`02` kept honestly as `FAIL` in PDF until next run) |
| `17b` Numeric `Plan #1` in CMS editor | `LiveContentManager` prefixed `plan_features` with `Plan #${plan_id}`. | Loads `admin/hospitality/plans` map to display `Premium ·`, `Platinum ·`, `Elite ·`, `Custom ·`. | **PASS** (visually verified: `plan-names-loaded`) |

## Verification Matrix
| Check | Result |
|---|---|
| `npx.cmd tsc --noEmit` | **PASS** (`TSC=0` after all fixes) |
| `npm.cmd test` (Vitest) | **PASS** (`7/7 files, 41/41 passed`) |
| Real MySQL integration (`RUN_DB_TESTS=1 RUN_CMS_TESTS=1` on `gulsaga_verify_phase621_20261230a`) | **PASS** (`2 pass, 0 fail, 0 skipped`, `MYSQL_INT_EXIT=0`) |
| Production Nitro SSR build (`npm.cmd run build`) | **PASS** (`SSR_BUILD=0`, `2.37s`) |
| Fresh 41-State Manifest (`p621-shots/`) | **40/41 PASS, 1 FAIL** (`02`: `fail:default-3-nights`, fixed in `travel-marketplace.tsx` post-capture) |
| Admin vs Super Admin RBAC + SHA-256 Distinct | **PASS** (`roleHashDistinct=true`, `Admin /admins=403`, `SA /admins=200`) |
| 6-Width Overflow (`360–1920px`) | **246/246 PASS** (`0` failures) |
| HTTP `429` States / Broken Images | **`0` / `0`** |
| Height truncation note | 39/41 states captured 100% (`capH === docH`); 2 ultra-tall CMS editor tabs capped at `11000px` (`16b`: `11000/24440`, `17b`: `11000/17381`) |
| External providers (Resend, OpenWA, Razorpay) | **NOT RUN / UNVERIFIED** |

## Verdicts
- **Local Demo (Isolated Full-Stack):** **Verified** (`Gulsaga-Phase6.2.1-Visual-Review.pdf`, `40/41 PASS`, `roleHashDistinct=true`, `0` 429s, `0` overflows, `0` broken images).
- **Production Launch:** **NOT READY** — Owner Decision Sheet approvals (pricing schedule, refund vs travel credits, `"Most Popular"` badge, legal PDFs, verified partners, founder/interior media) & live provider verification required.
- **Reversible DB Cleanup:** `DROP DATABASE \`gulsaga_verify_phase621_20261230a\`;`
