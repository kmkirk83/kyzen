# EXECUTION_STATE.md

> Single source of truth for autonomous agents.  
> **Read at start of every cycle. Update at end of every cycle.**

Last updated: 2026-12-18T17:14:00Z  
Autonomy level: **L1**  
Active product: **Kyzen** (`kmkirk83/kyzen`)

---

## Current priority

**Historical (2026-12-18): sale-readiness package assembled (P0–P5). Superseded 2026-12-23 — asset-sale framing retired; see docs/EXECUTOR_GUARDRAILS.md. Executor changes are PR-only per AGENTS.md.**

1. Live measure→Neon persist verified (POST/GET with x-organization-id returns persisted runs, aggregate.persisted: true).
2. Dashboard Evidence loads client-side from GET /api/visibility/measure (org_acme_demo has 82+ runs).
3. Onboarding wizard and batch measure path documented and previously verified.
4. Listing assets (LISTING.md, BUYER_RUNBOOK.md, DEMO.md, OUTREACH_BATCH.md) current.
5. HUMAN: record 60s walkthrough from docs/DEMO.md script; post listing; send outreach.

---

## Smoke results (2026-12-18)

| Check | Result |
|-------|--------|
| `GET /api/health` | **200** |
| `GET /api/readiness` | **200** — DB + auth configured; AI providers not set (mock intentional) |
| `POST /api/visibility/measure` + GET same org | **PASS** — new run persists, aggregate count 1, persisted true |
| Default GET /api/visibility/measure | org_acme_demo, 82 runs, persisted true |
| `/dashboard`, `/onboarding`, `/start` | **200** |

Conclusion (2026-12-18, historical): **production demo verified.** Neon Evidence path confirmed. Residual: local CI not run in agent env; walkthrough video is human task.

---

## Next concrete action

1. HUMAN: record 60s from docs/DEMO.md and attach URL to README.
2. HUMAN: post Acquire listing using docs/LISTING.md copy; send first outreach from docs/OUTREACH_BATCH.md.
3. Optional: run `bash scripts/local-ci.sh` locally to clear residual CI note.
4. Backlog only after close: queue, Stripe, native Android.

---

## Blockers

| Blocker | Owner |
|---------|-------|
| GitHub Actions | Verified running 2026-12-18; earlier main CI red was lockfile drift, fixed by PR #77 + lint fix |
| Walkthrough video not recorded | Human — 60s script in docs/DEMO.md |
| Live AI keys absent | Human (mock is fine and labeled for demos) |

---

## Session log

- 2026-12-06: Sprint 1 + AGENTS on main
- 2026-12-10: Mission UI on main; smoke found API OK
- 2026-12-16–18: Sale readiness package assembled; Neon persist re-verified

---

## Reconciliation
- Current main baseline: 6a46bb508122d5af087d1667096a7144d0fe1031.
- PR #75 integrity work transplanted onto a new branch from current main, excluding its older dashboard file.
- Latest main dashboard/sidebar was preserved as the redesign base.
- PR #76 https://github.com/kmkirk83/kyzen/pull/76 merged 2026-12-21 (merge commit 130b5db7) after #77 lockfile fix, lint fix, and CI write-access fix (contents:read, lockfile auto-repair removed); CI green on head d972431b before merge.
- PR #75 closed as superseded, not merged.

## Implemented
- Live provider citations only extracted from URLs present in provider output; no fabricated fallback citations.
- OpenAI/Anthropic timeouts and normalized safe errors.
- Mock results explicitly labeled [MOCK SIMULATION], no citations, not live.
- Configured DB read/write failures fail closed.
- Failed engine attempts persist with explicit failure status and are excluded from successful aggregates.
- Regression suites for provider failure, citations, mock provenance, partial multi-engine failure, evidence readback, and tenant-scoped queries.
- Next.js/Zod and selected transitive dependency updates.
- Advanced dashboard is default, with updated responsive sidebar, navigation, layout, cards, type, spacing, focus and mobile states.
- Real measurement aggregate drives headline score/pillars when available.
- Signal cards show successful runs, active providers, recent cited evidence count, and failed engine runs using API data.
- Sample surface comparison is explicitly labeled as reference catalog when measured aggregates exist.
- Fictional demo user and false "systems operational"/"data resets daily" claims removed from primary dashboard.
- Stale Mission Control compliance screens were retired; /mission routes redirect to the actual AI visibility dashboard and relevant sections.
## Design references
Patterns reviewed in Peec AI, Profound, and Otterly: visibility score, engine coverage, prompts, citation sources, competitor comparisons, trends, and prioritized actions. Kyzen uses category patterns only, not competitor branding or unsupported claims.
## Verification
- Earlier pre-reconciliation branch: 11 Jest suites / 45 tests, lint, typecheck, Prisma generation, and Next build passed.
- Current reconciled and redesigned head has not yet completed exact-head CI or preview validation.
- Latest Vercel deployment for 2086b6876c123b425fd114a0439216fbe8653204 was QUEUED at last check; prior exact branch head was BUILDING.
- GitHub Actions failure before runner assignment remains unexplained (zero steps, runner_id 0).
- package-lock remains stale; npm ci is not verified.
- Real database persistence and route-level tenant isolation need an authorized non-production test database.
- Live provider verification requires configured provider credentials.
## Next queue
1. Check exact-head Vercel deployment and build events; verify /dashboard and /mission redirects.
2. Validate mobile and desktop layout in preview.
3. Regenerate package-lock in an authorized Node 24 environment and commit it.
4. Run lint, typecheck, Jest, Prisma validation/generation, and production build on exact head.
5. Add route-level tenant override, viewer write-denial, and cross-tenant read tests.
6. Verify persistence/readback against a dedicated non-production DB.
7. Replace remaining sample-only surface/recommendation outputs with evidence-backed tenant data or clearly label them as sample.
8. Add real competitor share-of-voice, citation-domain gaps, and time-series trends only after source data and query paths exist.
## Safety invariants
- No fabricated citations, evidence, provider results, historical measurements, timestamps, or customer activity.
- Sample data must be labeled; never present as live.
- Tenant identity comes from trusted server auth and every read/write is tenant-scoped.
- Provider failures are not zero-visibility successes.
- Never expose keys, response bodies, auth headers, stack traces, or sensitive provider diagnostics.
- Kyzen remains an AI visibility intelligence product, not a compliance dashboard.
## Verification and follow-on work (2026-12-14)
- Exact UI-reconciliation head `65bee3edce95350516c5e03a79be7e60a8bec6bc` reached Vercel READY. Its production build compiled, passed TypeScript, generated all 29 static pages, and listed the dashboard, measurement APIs, and legacy mission redirects.
- GitHub Actions failure was traced to `npm ci`: package-lock belonged to an older Clarion package/version and had missing/incompatible dependency records.
- GitHub Actions regenerated and committed the synchronized lockfile as `b45ee076d76426d3b87bdb4002212e685d12deb1`; clean `npm ci`, Prisma generation, and Prisma validation passed.
- Local validation: ESLint passed; TypeScript passed; Jest 11 suites / 46 tests passed; Prisma schema validation and client generation passed with a non-production placeholder DATABASE_URL.
- Fixed in-memory multi-engine ordering so failed-engine status follows provider execution order; regression test passes.
- Dashboard surface scores now aggregate successful tenant measurement runs by surface; recommendations derive from measured tenant pillars and surface scores. Sample-only surface recommendations and sample engine-rank fallback are removed from tenant intelligence.
- CI test isolation now clears DATABASE_URL for unit tests; a PostgreSQL 16 service is configured for the Prisma db-push build step.
- Mobile viewport QA is complete on the latest preview: 390px viewport, 390px document width, four intelligence cards in a two-column grid, menu available, and no horizontal overflow.
- Competitor share-of-voice, citation-domain intelligence, prompt-level tracking, 30-day trend history, and optimization workflows are implemented through a tenant-scoped endpoint and dashboard panels. Actual comparison values require configured competitors, active prompts, and live provider runs.
- GitHub CI now passes the full build using a PostgreSQL 16 service; the latest Vercel preview also reached READY and generated all 29 static pages.
## Latest QA findings (2026-12-14)
- Mobile viewport QA at 390px exposed horizontal overflow from the off-canvas menu and help popovers; mobile-only overflow clipping and right-aligned tooltip bounds were added in `a66b859`.
- CI test isolation uses `unset DATABASE_URL && npm run test`; PostgreSQL 16 is available for Prisma db-push during build.
- Latest exact preview: deployment `dpl_FowqgbAGU4mfGmgKAv5p2JKsznE6`, commit `13b4252c0c827fb2519ef20e7801957e7ce4fb59`, state READY. Mobile viewport automation verified `documentWidth=390` at `viewport=390`.
## Intelligence data services (2026-12-14)
- Added tenant-scoped `GET /api/intelligence` aggregations for live-provider competitor share of voice, citation-domain frequency, tracked prompt mention rates, 30-day trend points, and evidence-backed optimization actions.
- Mock-provider runs remain visible in the prompt run counts but are excluded from competitor share-of-voice, citation-domain claims, and live trend history. The API returns explicit empty states when live evidence or competitor configuration is missing.
- Added dashboard panels for competitor comparison, citation domains, prompt tracking, trend history, and action workflows. Raw provider responses are not returned by the intelligence endpoint.
- CI run `49271595795` passed install, Prisma generation/validation, lint, typecheck, all 12 Jest suites / 47 tests, build, and artifact upload. Latest preview for commit `13b4252` is READY.

- Added a route regression test that proves tenant scoping and that mock runs cannot inflate competitor share-of-voice, citation domains, or live prompt/trend metrics.

- Live preview API check returned HTTP 200 for demo tenant `org_acme_demo` with `authenticated:false`, 0 live runs, 78 mock runs, 0 competitor mentions, 0 citation domains, and 0 trend points. Empty states and the live-provider setup action appeared as intended; no mock data was presented as real competitive intelligence.
## Continued dashboard work (2026-12-19)
- Added `TrendVisualization` to the advanced dashboard, using only the tenant intelligence endpoint's real 30-day live-provider trend points.
- Added switchable Line, Area, Bars, and Table views; chart labels expose the measured 0–100 visibility scale and run counts. Empty history remains an explicit empty state.
- Added responsive chart controls, grid, axis, and table styling. No sample values or fabricated history are introduced.
- Commits: `23af883` (chart component), `5586ecf` (dashboard integration), with styling and this state update in the following commit(s).
- Exact-head CI and Vercel preview verification are pending for the new commits. PR #76 remains human-merge only; no merge or production promotion performed.
- Next: verify exact-head CI and preview; inspect graph controls at desktop and 390px mobile; then reconcile screenshot-specific spacing, labels, and remaining dashboard interactions against the supplied reference image.

- 2026-12-21: #77 merged, lint fix on main; #76 updated with main, lockfile regeneration via CI sync, ci.yml write-access removal to follow before merge.
