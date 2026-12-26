# EXECUTION_STATE.md

> Single source of truth for autonomous agents.
> **Read at start of every cycle. Update at end of every cycle.**

Last updated: 2026-12-24
Autonomy level: **L1**
Active product: **Kyzen** (`kmkirk83/kyzen`)
Main head at last update: `403ef67`

---

## Current priority

**Agency GEO reporting wedge — live run proven 2026-12-24; Jan 5 demand test next.**
Kyzen is a GEO client-reporting and citation-gap platform for founder-led
agencies (5–30 clients). It is not an AI-visibility tracker clone and it is
**not for sale as an asset**: the former the former listing-ready claim / $4k–$9k /
Escrow framing is retired (2026-12-23 repositioning). Asset-sale docs
(`docs/LISTING.md`, `docs/OUTREACH*.md`, `docs/LOOM_SCRIPT.md`,
`docs/SALE_READINESS.md`) are superseded historical records — do not send
or quote them.

1. **Live runs proven (2026-12-24).** Gemini `gemini-3.5-flash-lite` via the
   OpenAI-compatible endpoint persisted 2 live Evidence runs (scores 95/85,
   citations 3/2). Root cause of earlier 404s was retired model names, not
   keys (error-body logging, PR #86). Other engines (OpenAI, Anthropic,
   Perplexity, xAI, Groq) are env-gated and shown not configured until keys
   are added; mock data is demo-only and labeled.
2. **Demand test: Tuesday 2027-01-05.** Free GEO citation audit +
   15-minute call; $399 30-day pilot (3 workspaces) introduced on the call.
   Offer and price are locked — do not change mid-test. Nothing sent yet.
3. P0 before Jan 5: live run proven (done), broken-UI fixes landed (#82),
   free audit available as a shareable link.
4. Pricing: free audit; $399 pilot; Agency $149/mo (5 workspaces);
   Agency Pro $349/mo (15); +$25/mo per additional workspace. Revenue $0.

## Recently merged

- PR #87 (multi-engine actuals, graphic measurement styles, competitor
  attributes, dashboard UX) merged `784acb2`; PR #84 (executor guardrails)
  merged `0fac21f`; PR #88 (docs stale-claims cleanup v2) merged `403ef67`;
  PR #86 (provider error-body logging) merged `496d67d`.

- PR #82 (UI sweep: onboarding steps, heading clipping, honest provider
  readiness "Configured · unverified", mobile layout) merged `990b923`.
- PR #83 (agency GEO site: hero, pricing, compare, answers, llms.txt,
  schema) merged `bc786e0`.
- PR #81 (reference dashboard rebuilt on current main, presentation-only;
  no auth/API/demo-login changes) merged `25c53c86`.
- PR #79 closed as superseded by #81. Its demo-login security gate was
  sidestepped by #81, not waived: do not revive demo-login database-backed
  routes without verified identity or seeded-demo-only gating.

## CI status

GitHub Actions CI is running (verified running 2026-12-26 (check-runs on main 0088c5f: Lint/Typecheck/Test/Build, Docker Build, release, Executor guardrails — all success);
#81/#82/#83 merged on green CI). Any doc claiming the retired CI claim or
requiring local-ci as a substitute is stale; `npm run local:ci` remains an
optional offline pre-push gate. Executor/automation must not regenerate
the retired CI claim claim.

## Next concrete action

1. Rerun batch measure post-#87 and record per-engine visibility/security/
   rank-range actuals; screenshot for the demand test.
2. Finalize free-audit shareable link and Jan 5 prospect pack (warm names
   over cold rows); send 2027-01-05 from the owner's accounts.

## Blockers

| Blocker | Owner |
|---------|-------|
| Additional engine keys (OpenAI/Anthropic/Perplexity/xAI/Groq) | Human (credential only); Gemini live already |
| GitHub Actions | Not a blocker: verified running 2026-12-26 (check-runs on main 0088c5f: Lint/Typecheck/Test/Build, Docker Build, release, Executor guardrails — all success); CI green on recent merges |
| Demand-test send | Scheduled 2027-01-05; offer locked, nothing sent yet |

---

## Session log (historical — entries below predate the 2026-12-23 repositioning; sale-readiness/listing claims in them are superseded)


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
