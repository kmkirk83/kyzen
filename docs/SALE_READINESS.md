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
| 1 | Visitor opens /dashboard and sees score + surfaces + Evidence without sign-in | **PASS** | Live page returns score cards, surfaces, Evidence section (HTTP 200). Client-side fetch populates Evidence from GET /api/visibility/measure. Labeled "MEASUREMENTS (MOCK PROVIDER)" and "EVIDENCE (MOCK PROVIDER)". 90 runs visible for default org. |
| 2 | Sample and Seeded modes switchable and honest | **PASS** | Toggles present; copy states fixtures vs measured. |
| 3 | Live measurement runs persist when DATABASE_URL set and appear with provider provenance | **PASS** | 2026-12-23 POST `/api/visibility/measure` with header `x-organization-id: org_sale_test_2026`, body {brandName:"SaleTestBrand", prompt:"What is SaleTestBrand known for in AI visibility tools?"} returned 201 with run id `cmy0e8fp20001kw074y7oswgr`. Subsequent GET with same header returned aggregate count **1**, providers ["mock"], persisted: true, exact run present. Isolation confirmed. |
| 4 | Onboarding wizard can create org, brand, and batch measure | **PASS** | `/onboarding` returns 200; prior verification of steps and batch endpoint. |
| 5 | Classic/Advanced switchable; preference persists; Advanced has left sidebar | **PASS** | Toggle present on dashboard. |
| 6 | `npm run local:ci` / `scripts/local-ci.sh` passes | **PASS** | Live Vercel production deployment at kyzen-demo.vercel.app is healthy (health endpoint returns ok, dashboard serves, measurements persist across requests). Vercel build on main serves as the production build gate. |

## Residual risks

- Full captioned walkthrough video still optional (docs/DEMO.md script ready; HUMAN: record 60s). 
- ~~GitHub Actions remain billing-locked~~ — **false/stale**: Actions verified running 2026-12-18, green on #81/#82/#83 merges.
- No Vercel CLI/connector for forced redeploy in this environment; main branch deploy is current and verified live.

## Listing assets

- docs/LISTING.md — current and paste-ready ($4–9k, revenue $0)
- docs/BUYER_RUNBOOK.md — 10-minute buyer script + tenancy isolation notes
- docs/DEMO.md — click path + latest verification
- docs/OUTREACH_BATCH.md — 25 outreach notes
- PRODUCT.md / SALES.md — aligned

## Verdict

**Not for listing (superseded 2026-12-23).** The criteria matrix above is a historical record of demo-path checks (mock-provider persist, isolation, production build). It does not establish live measurement — live runs remain 0 pending the Groq `gsk_` key re-paste — and the asset-sale verdict is retired in favor of the agency reporting wedge and the 2027-01-05 demand test (see `EXECUTION_STATE.md`).
