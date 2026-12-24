# Kyzen — Product Specification (one-page)

**Job to be done:** Show an agency's clients exactly where AI answers cite
competitors instead of them — and what to fix this month — in a white-label
report the agency can send.

**Category:** GEO client-reporting and citation-gap platform for agencies.
Not a generic "AI Visibility Intelligence" tracker, and not an asset for
sale (former $4k–$9k listing framing retired 2026-12-23).

**Primary users**
- Founder-led SEO/GEO agencies, 2–20 staff, 5–30 clients, selling or about
  to sell GEO retainers. Buyer: agency owner / head of SEO.
- Explicitly not now: enterprise brands, solo bloggers, direct e-commerce.

**Core outcomes (acceptance criteria)**
1. A visitor can open `/start` → `/dashboard` and see a visibility score, surface breakdown, and Evidence panel without signing in.
2. Sample and Seeded catalog modes are switchable and honest about being fixtures; mock runs are labeled mock, never live.
3. Measurement runs persist when `DATABASE_URL` is set and appear in Evidence with provider provenance. **Live runs proven 2026-12-24** (Gemini `gemini-3.5-flash-lite`, 2 persisted live Evidence runs); other engines env-gated/not configured, mock labeled demo-only.
4. Onboarding wizard can create an org, brand, and batch measure end-to-end.
5. Free citation audit (domain + prompts → shareable report) is the wedge into the $399 pilot.
6. GitHub Actions CI is green on PRs (not blocked by account billing); `npm run local:ci` is the optional offline equivalent: install → prisma generate/validate → lint → typecheck → test → build.

**Out of scope now**
- Enterprise SSO/self-host, classic/advanced dual UI modes, tracker-clone feature race
- Live multi-tenant billing enforcement beyond schema scaffolding
- Asset-sale packaging (listing/outreach/Escrow docs are superseded)
- Full Action Center / content-agent automation (next commercial slice)
- Replacing GitHub Actions (CI is the merge gate; see docs/EXECUTOR_GUARDRAILS.md)

**Commercial framing**
Revenue $0. Free audit → $399 30-day pilot (3 workspaces) → Agency $149/mo
(5 workspaces) / Agency Pro $349/mo (15) / +$25/mo per extra workspace.
Demand test sends Tuesday 2027-01-05; offer locked until then.
