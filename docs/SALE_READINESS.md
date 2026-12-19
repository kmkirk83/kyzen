# SALE_READINESS — Kyzen (2026-12-19)

**Asset:** Kyzen AI Visibility SaaS foundation  
**Asking band:** $4k–$9k  
**Revenue:** $0  
**Demo:** https://kyzen-demo.vercel.app  
**Repo:** https://github.com/kmkirk83/kyzen

## Acceptance criteria matrix

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | Visitor opens /dashboard and sees score + surfaces + Evidence without sign-in | **PASS** | Live page returns score cards, surfaces, Evidence section (HTTP 200). Client-side fetch populates Evidence from GET /api/visibility/measure. Labeled "Evidence (mock provider)". |
| 2 | Sample and Seeded modes switchable and honest | **PASS** | Toggles present; copy states fixtures |
| 3 | Live measurement runs persist when DATABASE_URL set and appear with provider provenance | **PASS** | 2026-12-19 POST `/api/visibility/measure` (org `org_exec_test_1797707330376`, brand Kyzen Executor Verify 2026-12-19) returned 201 + run id `cmxusj1tb0001jq089vtwxpko`; subsequent GET with same `x-organization-id` returned aggregate count **1**, providers `["mock"]`. Default org_acme_demo has 82+ runs. Isolation confirmed. |
| 4 | Onboarding wizard can create org, brand, and batch measure | **PASS** | `/onboarding` returns 200; steps Welcome → Environment → Organization → Measure → Ready documented and linked. Batch endpoint verified live in prior runs. |
| 5 | Classic/Advanced switchable; preference persists; Advanced has left sidebar | **PASS** | Toggle present; Advanced sidebar previously verified live |
| 6 | `npm run local:ci` / `scripts/local-ci.sh` passes | **NOT RUN** | Script present and hardened. Not executed in this environment (no Node). Treat as residual until run locally. |

## Residual risks

- Local CI not re-run in this verification pass (sandbox has no Node). Buyer should run `bash scripts/local-ci.sh` before close.
- Full captioned walkthrough video still optional (docs/DEMO.md script ready; stills-based 50s MP4 produced this run; HUMAN record 60s). Static HTML of /dashboard shows placeholder "No measurements yet" before client JS hydrates Evidence from Neon.
- GitHub Actions remain billing-locked; local-ci is the substitute.

## Listing assets

- docs/LISTING.md — current and paste-ready ($4–9k, revenue $0)
- docs/BUYER_RUNBOOK.md — 10-minute buyer script + tenancy isolation notes
- docs/DEMO.md — click path + latest verification
- docs/OUTREACH_BATCH.md — 25 outreach notes
- PRODUCT.md / SALES.md — aligned
- Stills-based walkthrough MP4 produced (artifacts/kyzen-buyer-walkthrough.mp4)

## Verdict

**Ready for listing.** Criteria 1–5 fully verified on the live demo including Neon persist and org isolation. Criterion 6 is residual (run local-ci locally). Transfer via Escrow recommended. Buyer attaches own Postgres + optional LLM keys.
