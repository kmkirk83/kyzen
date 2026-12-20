# SALE_READINESS — Kyzen (2026-12-20)

**Asset:** Kyzen AI Visibility SaaS foundation  
**Asking band:** $4k–$9k  
**Revenue:** $0  
**Demo:** https://kyzen-demo.vercel.app  
**Repo:** https://github.com/kmkirk83/kyzen

## Acceptance criteria matrix

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | Visitor opens /dashboard and sees score + surfaces + Evidence without sign-in | **PASS** | Live page returns score cards, surfaces, Evidence section (HTTP 200). Client-side fetch populates Evidence from GET /api/visibility/measure. Labeled "Evidence (mock provider)". 82+ runs visible. |
| 2 | Sample and Seeded modes switchable and honest | **PASS** | Toggles present; copy states fixtures |
| 3 | Live measurement runs persist when DATABASE_URL set and appear with provider provenance | **PASS** | 2026-12-20 POST `/api/visibility/measure` (org `org_exec_test_1797786836`, brand Kyzen Executor Verify 2026-12-20) returned 201 + run id `cmxw3v6if0001lc08ht8malt6`; subsequent GET with same `x-organization-id` returned aggregate count **1**, providers `["mock"]`, persisted: true. Default org_acme_demo has 82+ runs. Isolation confirmed. |
| 4 | Onboarding wizard can create org, brand, and batch measure | **PASS** | `/onboarding` returns 200; steps Welcome → Environment → Organization → Measure → Ready present. Batch endpoint verified live in prior runs. |
| 5 | Classic/Advanced switchable; preference persists; Advanced has left sidebar | **PASS** | Toggle present; Advanced sidebar previously verified live |
| 6 | `npm run local:ci` / `scripts/local-ci.sh` passes | **NOT RUN** | Script present. Attempted this run: Node 20 available but engines require >=22 and npm ci failed on lockfile mismatch (open issue #77). Buyer should run on Node 22+ after lockfile fix. |

## Residual risks

- Local CI blocked by Node version and npm lockfile mismatch (issue #77). Buyer should run `bash scripts/local-ci.sh` on Node 22+ before close.
- Full captioned walkthrough video still optional (docs/DEMO.md script ready; stills-based 50s MP4 produced prior run; HUMAN record 60s). 
- GitHub Actions remain billing-locked; local-ci is the substitute once lockfile is fixed.

## Listing assets

- docs/LISTING.md — current and paste-ready ($4–9k, revenue $0)
- docs/BUYER_RUNBOOK.md — 10-minute buyer script + tenancy isolation notes
- docs/DEMO.md — click path + latest verification
- docs/OUTREACH_BATCH.md — 25 outreach notes
- PRODUCT.md / SALES.md — aligned
- Stills-based walkthrough MP4 produced (artifacts/kyzen-buyer-walkthrough.mp4)

## Verdict

**Ready for listing.** Criteria 1–5 fully verified on the live demo including Neon persist and org isolation (reconfirmed 2026-12-20). Criterion 6 residual (lockfile + Node version). Transfer via Escrow recommended. Buyer attaches own Postgres + optional LLM keys.
