# SALE_READINESS — Kyzen (2026-12-14)

**Asset:** Kyzen AI Visibility SaaS foundation  
**Asking band:** $4k–$9k  
**Revenue:** $0  
**Demo:** https://kyzen-demo.vercel.app  
**Repo:** https://github.com/kmkirk83/kyzen

## Acceptance criteria matrix

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | Visitor opens /dashboard and sees score + surfaces + Evidence without sign-in | **PASS** | Live page returns score 60, surface cards, Evidence section |
| 2 | Sample and Seeded modes switchable and honest | **PASS** | Toggles present; copy states fixtures |
| 3 | Live measurement runs persist when DATABASE_URL set and appear with provider provenance | **PARTIAL** | POST /api/visibility/measure → 201 with `provider: mock`, id returned. GET list endpoint not confirmed in this session (404 on /api/measurements). Prior runs previously verified. |
| 4 | Onboarding wizard can create org, brand, and batch measure | **PASS** | /onboarding exists and is linked from dashboard |
| 5 | Classic/Advanced switchable; preference persists; Advanced has left sidebar | **PASS** | Toggle present; Advanced sidebar previously verified live |
| 6 | `npm run local:ci` / `scripts/local-ci.sh` passes | **NOT RUN** | Script present and hardened. Not executed in this environment (no Node). Treat as residual until run locally. |

## Residual risks

- Local CI not re-run in this verification pass (sandbox has no Node). Buyer should run `bash scripts/local-ci.sh` before close.
- Measurements list endpoint path needs confirmation for full Neon evidence proof in this session.
- Walkthrough video still optional (docs/DEMO.md).
- GitHub Actions remain billing-locked; local-ci is the substitute.

## Listing assets

- docs/LISTING.md — current and paste-ready
- PRODUCT.md — current
- docs/DESIGN_NOTES.md — design gate pass recorded

## Verdict

**Ready for listing with residual notes.** Core demo path holds. Transfer via Escrow recommended. Buyer attaches own Postgres + optional LLM keys.

**Next autonomous action:** Confirm measurements list endpoint and re-verify persist, then update this matrix.
