# Kyzen — Product Specification (one-page)

**Job to be done:** Help a brand owner or growth team know how AI answer engines, assistants, and search overviews talk about their brand — and what to do next.

**Primary users**
- Buyers evaluating the digital asset (demo path)
- Operators who will attach their own Postgres + optional LLM keys after transfer

**Core outcomes (acceptance criteria)**
1. A visitor can open `/start` → `/dashboard` and see a visibility score, surface breakdown, and Evidence panel without signing in.
2. Sample and Seeded catalog modes are switchable and honest about being fixtures.
3. Live measurement runs (mock or real provider) persist when `DATABASE_URL` is set and appear in Evidence with provider provenance.
4. Onboarding wizard can create an org, brand, and batch measure end-to-end.
5. Classic and Advanced UI modes are user-switchable; preference persists in localStorage. Advanced includes a persistent left sidebar (Overview / Measurements / Evidence / Settings).
6. `npm run local:ci` (or `bash scripts/local-ci.sh`) passes: install → prisma generate/validate → lint → typecheck → test → build.

**Out of scope for this foundation**
- Live multi-tenant billing enforcement beyond schema scaffolding
- Full Action Center / content-agent automation (next commercial slice)
- Replacing GitHub Actions (CI is the merge gate; see docs/EXECUTOR_GUARDRAILS.md)

**Commercial framing**
Digital asset, revenue $0, asking band $4k–$9k. Transfer via Escrow. Demo is the primary proof.

**Design modes**
- **Classic (default):** Spacious, buyer-facing, marketing-friendly hierarchy.
- **Advanced:** Density and motion language aligned to the enterprise measurement mockups (circular score treatment, tighter cards, multi-column Evidence, persistent left sidebar). Not a product pivot to compliance tooling.
