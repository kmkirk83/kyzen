# Kyzen

**GEO client-reporting and citation-gap platform for agencies** — Kyzen shows
agency clients exactly where AI answers cite their competitors instead of
them, and what to fix this month. White-label reports for every client, one
dashboard.

Built for founder-led SEO/GEO agencies (5–30 clients) who need monthly
proof-of-work for GEO retainers, not another AI-visibility tracker.

## Current status (2026-12-24)

- Main: `403ef67` — PRs #81/#82/#83 (dashboard, UI sweep, agency site),
  #84 (executor guardrails), #86 (provider error-body logging), #87
  (multi-engine actuals + graphic measurement styles), and #88 (docs
  stale-claims cleanup v2) merged; PR #79 closed as superseded by #81.
- GitHub Actions CI is running (verified running 2026-12-26 (check-runs on main 0088c5f: Lint/Typecheck/Test/Build, Docker Build, release, Executor guardrails — all success);
  merged PRs above landed on green CI). Older docs claiming the retired CI claim
  are stale.
- **Live provider runs: proven 2026-12-24.** Gemini
  `gemini-3.5-flash-lite` persisted 2 live Evidence runs (scores 95/85,
  citations 3/2). Other engines are env-gated and shown not configured
  until keys are added; mock/sample data is labeled, never live.
- Revenue: $0. Demand test sends **Tuesday 2027-01-05**: free GEO citation
  audit + 15-minute call, $399 30-day pilot introduced on the call.
- Kyzen is **not for sale as an asset**. The former $4k–$9k / Escrow listing
  framing is retired; see `SALES.md` for the current agency offer.

## Live demo

Primary: **https://kyzen-demo.vercel.app**

- Quick start: `/start`
- Dashboard: `/dashboard` (sample/seeded fixtures + persisted Evidence when
  `DATABASE_URL` is set; persisted Evidence includes live Gemini runs)
- Onboarding wizard: `/onboarding`

Public demo includes persisted live measurement runs (Gemini `gemini-3.5-flash-lite`); engines without a configured key are shown as not configured, never simulated. Mock measurement is opt-in only and labeled as such. No API keys required for evaluation.

## Screenshots

![Kyzen dashboard showing live Evidence runs and multi-engine AI visibility actuals](docs/assets/kyzen-dashboard.png)

*Kyzen dashboard (production demo, Dec 2026): live Evidence runs above
per-engine actuals — Gemini live (`gemini-3.5-flash-lite`), unconfigured
engines greyed as not configured, never simulated.*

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

**Scope boundary:** Live tenant measurement persistence is wired (Neon on the public demo). Live measurement uses configured providers only; mock measurement is opt-in (`KYZEN_ALLOW_MOCK_MEASUREMENT=1`) and labeled, with no silent mock fallback in live mode. Sample/seeded catalogs remain available without a database for quick evaluation. Tenancy isolation by `x-organization-id` is verified on the measure API (see docs/BUYER_RUNBOOK.md).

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

GitHub Actions CI runs on every pull request and on pushes to `main`
(verified running, re-verified 2026-12-26 on main 0088c5f (all check-runs success)) and is the merge gate (green CI
required). The offline equivalent is available for pre-push checks:

```bash
npm run local:ci
# or
bash scripts/local-ci.sh
```

This runs the full gate: `npm ci` → Prisma generate + validate → lint → typecheck → test → build. It fails hard on any error (no silent `|| true`).

## Environment variables

See `.env.example`. Most variables are optional for the sample-data evaluation path. Set `DEMO_MODE=true` to force demo messaging. Optional provider keys (e.g. `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`) enable live engine measurement; unconfigured engines report as not configured. Mock measurement requires `KYZEN_ALLOW_MOCK_MEASUREMENT=1`.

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

## Agency offer

Kyzen is a GEO client-reporting and citation-gap platform for founder-led
SEO/GEO agencies. See `SALES.md` for the current offer: free citation
audit, $399 / 30-day pilot, Agency $149/mo (5 workspaces), Agency Pro
$349/mo (15 workspaces), additional workspaces $25/mo each.

## License

See [LICENSE](LICENSE).
