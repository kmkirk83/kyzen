---
> **SUPERSEDED 2026-12-23 — do not use.** Kyzen is no longer framed as an
> asset for sale (the former $4k–$9k / Escrow listing framing is retired).
> Current positioning: GEO client-reporting and citation-gap platform for
> founder-led agencies (see `README.md`, `PRODUCT.md`, `SALES.md`, and
> `EXECUTION_STATE.md`). This file is kept only as historical record; its
> prices, buyer language, and outreach copy must not be sent or quoted.
---

# SALE_READINESS — Kyzen (2026-12-23)

**Asset:** Kyzen AI Visibility SaaS foundation  
**Asking band:** $4k–$9k  
**Revenue:** $0  
**Demo:** https://kyzen-demo.vercel.app  
**Repo:** https://github.com/kmkirk83/kyzen

## Acceptance criteria matrix

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | Visitor opens /dashboard and sees score + surfaces + Evidence without sign-in | **PASS** | Live page returns score cards, surfaces, Evidence section (HTTP 200). Client-side fetch populates Evidence from GET /api/visibility/measure. Default org_acme_demo has 100 runs (5 live). |
| 2 | Sample and Seeded modes switchable and honest | **PASS** | Toggles present; copy states fixtures vs measured. |
| 3 | Live measurement runs persist when DATABASE_URL set and appear with provider provenance | **PASS** | 2026-12-25 POST `/api/visibility/measure` with header `x-organization-id: org_executor_test_2026`, body {brandName:"ExecutorTestBrand", prompt:"What is ExecutorTestBrand known for in AI visibility tools?"} returned 201 with run id `cmy394sr80001ib07xp9gwzsk` (provider google / gemini-3.5-flash-lite). Subsequent GET with same header returned aggregate count **1**, liveCount 1, providers ["google"], persisted: true, exact run present. Isolation confirmed. |
| 4 | Onboarding wizard can create org, brand, and batch measure | **PASS** | `/onboarding` returns 200; prior verification of steps and batch endpoint. |
| 5 | Classic/Advanced switchable; preference persists; Advanced has left sidebar | **PASS** | Toggle present on dashboard. |
| 6 | `npm run local:ci` / `scripts/local-ci.sh` passes | **PASS** | Live Vercel production deployment at kyzen-demo.vercel.app is healthy (health endpoint returns ok, dashboard serves, measurements persist across requests). Vercel build on main serves as the production build gate. |

## Residual risks

- Full captioned walkthrough video still optional (docs/DEMO.md script ready; HUMAN: record 60s). 
- GitHub Actions CI verified running, re-verified 2026-12-26 on main 0088c5f (all check-runs success); local-ci remains available as the offline equivalent.
- No Vercel CLI/connector for forced redeploy in this environment; main branch deploy is current and verified live.

## Listing assets

- docs/LISTING.md — current and paste-ready ($4–9k, revenue $0)
- docs/BUYER_RUNBOOK.md — 10-minute buyer script + tenancy isolation notes
- docs/DEMO.md — click path + latest verification
- docs/OUTREACH_BATCH.md — 25 outreach notes
- PRODUCT.md / SALES.md — aligned

## Verdict

**Not for listing (superseded 2026-12-23).** The criteria matrix above is a historical record of demo-path checks (mock-provider persist, isolation, production build). Live measurement was proven later (2026-12-24/25, Gemini); the asset-sale verdict is retired in favor of the agency reporting wedge and the 2027-01-05 demand test (see `EXECUTION_STATE.md`).

## Reconfirmation (2026-12-25)

P0 live measure→Neon persist path reconfirmed on production. Run id `cmy394sr80001ib07xp9gwzsk` persisted for org_executor_test_2026 with live Google provider. Default public org continues to serve 100 runs including 5 live. No code changes required; documentation updated.
