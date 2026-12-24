# Kyzen

**AI Visibility Intelligence platform foundation** — multi-tenant SaaS for measuring and improving brand visibility across AI answers and search.

Built for commercialization: hosted SaaS first, developer platform second, enterprise self-hosting third.

## Live demo

Primary: **https://kyzen-demo.vercel.app**

- Buyer quick start: `/start`
- Visibility dashboard: `/dashboard` (sample/seeded fixtures + live Neon-persisted Evidence when DATABASE_URL is set)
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
- Working visibility dashboard with honest sample-data mode, seeded mode, and live Evidence panel
- Environment readiness checks and operational API endpoints
- Docker-ready standalone configuration
- CI, CodeQL, Dependabot, and release automation scaffolding
- Commercialization documentation (security, support, releases, contribution)

## For evaluators

1. Open `/start` for the guided evaluation path.
2. Open `/dashboard` to see the product surface (fixtures + live Evidence).
3. Review `prisma/schema.prisma` for the multi-tenant commercial model.
4. Hit `GET /api/visibility/summary`, `GET /api/visibility/measure`, and `GET /api/health`.

**Scope boundary:** Live tenant measurement persistence is wired (Neon on the public demo). Live measurement uses configured providers only; mock measurement is opt-in (`KYZEN_ALLOW_MOCK_MEASUREMENT=1`) and labeled, with no silent mock fallback in live mode. Sample/seeded catalogs remain available without a database for quick evaluation. Tenancy isolation by `x-organization-id` is verified on the measure API (see docs/BUYER_RUNBOOK.md).

## Local development

```bash
cp .env.example .env
npm ci
npm run dev
```

Open `http://localhost:3000/start` then `/dashboard`.

**Requirements:** Node.js 22+, npm 11+, PostgreSQL 15+ (only needed for live tenant wiring).

## Local CI

GitHub Actions CI runs on every pull request and on pushes to `main`
(verified running since 2026-12-18). The offline equivalent is available
for pre-push checks:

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
- `GET /api/readiness` — environment readiness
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
