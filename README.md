# Kyzen

**GEO client-reporting and citation-gap platform for agencies** — Kyzen shows
agency clients exactly where AI answers cite their competitors instead of
them, and what to fix this month. White-label reports for every client, one
dashboard.

Built for founder-led SEO/GEO agencies (5–30 clients) who need monthly
proof-of-work for GEO retainers, not another AI-visibility tracker.

## Current status (2026-12-23)

- Main: `25c53c86` — PRs #81 (reference dashboard), #82 (UI sweep), and #83
  (agency GEO site) merged; PR #79 closed as superseded by #81.
- GitHub Actions is **not** billing-locked (verified running 2026-12-18;
  merged PRs above landed on green CI). Older docs claiming a billing lock
  are stale.
- **Live provider runs: 0.** Persisted Evidence runs so far are mock-provider
  runs and are labeled as such. The live run is pending re-pasting a valid
  Groq key (starts `gsk_`) into `OPENAI_API_KEY` (Production) on the demo
  deployment, then redeploying and verifying Evidence live count > 0.
  Key presence alone is not proof of a live run — readiness is reported as
  "Configured · unverified" until a live run persists.
- Revenue: $0. Demand test sends **Tuesday 2027-01-05**: free GEO citation
  audit + 15-minute call, $399 30-day pilot introduced on the call.
- Kyzen is **not for sale as an asset**. The former $4k–$9k / Escrow listing
  framing is retired; see `SALES.md` for the current agency offer.

## Live demo

Primary: **https://kyzen-demo.vercel.app**

- Quick start: `/start`
- Dashboard: `/dashboard` (sample/seeded fixtures + persisted Evidence when
  `DATABASE_URL` is set; Evidence is mock-provider until the live run above)
- Onboarding wizard: `/onboarding`

Public demo includes persisted measurement runs (mock provider, labeled).
No API keys required for evaluation. Sample/seeded data is never presented
as live results.

## What is included

- Next.js 16 + TypeScript application
- Prisma multi-tenant model (organizations, memberships, reports, billing, API keys, audits)
- Visibility dashboard with honest sample-data mode, seeded mode, and Evidence panel with provider provenance
- Environment readiness checks and operational API endpoints
- Docker-ready standalone configuration
- CI, CodeQL, Dependabot, and release automation scaffolding

## For agency evaluators

1. Open `/start` for the guided evaluation path.
2. Open `/dashboard` to see the product surface (fixtures + Evidence).
3. Review `prisma/schema.prisma` for the multi-tenant model.
4. Hit `GET /api/visibility/summary`, `GET /api/visibility/measure`, and `GET /api/health`.

**Scope boundary:** Tenant measurement persistence is wired (Neon on the
public demo). Optional LLM providers fall back to deterministic mock, and
mock runs are labeled mock. Tenancy isolation by `x-organization-id` is
verified on the measure API.

## Pricing (agency offer)

- **Free audit:** 1 domain, 10 prompts, 2 engines, Kyzen-branded report.
- **Pilot:** $399 / 30 days, 3 client workspaces, weekly runs, white-label.
- **Agency:** $149/mo — 5 workspaces. **Agency Pro:** $349/mo — 15 workspaces.
- **Additional workspace:** $25/mo each.

See `SALES.md` for the full offer.

## Local development

```bash
cp .env.example .env
npm ci
npm run dev
```

Open `http://localhost:3000/start` then `/dashboard`.

**Requirements:** Node.js 22+, npm 11+, PostgreSQL 15+ (only needed for live tenant wiring).

## CI

GitHub Actions runs on every PR and is the merge gate (green CI required).
For an offline equivalent before pushing:

```bash
npm run local:ci
# or
bash scripts/local-ci.sh
```

This runs the full gate: `npm ci` → Prisma generate + validate → lint → typecheck → test → build. It fails hard on any error (no silent `|| true`).

## Environment variables

See `.env.example`. Most variables are optional for the sample-data evaluation path. Set `DEMO_MODE=true` to force demo messaging. Optional `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` enable live providers (mock always available and labeled). `OPENAI_BASE_URL` can point the OpenAI-compatible provider at Groq (`https://api.groq.com/openai/v1`); a valid Groq key starts with `gsk_`.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Production server |
| `npm run check` | Lint + typecheck + test + build |
| `npm run local:ci` | Full offline CI equivalent (pre-push gate) |
| `npm run prisma:validate` | Validate Prisma schema |

## HTTP endpoints

- `GET /api/health` — liveness
- `GET /api/readiness` — environment readiness (configured ≠ verified live)
- `GET /api/visibility/summary` — sample visibility contract used by `/dashboard`
- `GET /api/visibility/measure` — list/aggregate persisted runs (or memory)
- `POST /api/visibility/measure` — run a measurement
- `POST /api/integrations/telegram` — Telegram webhook relay

## License

See [LICENSE](LICENSE).
