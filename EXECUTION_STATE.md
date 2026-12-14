# EXECUTION_STATE.md

Last updated: 2026-12-14T11:18:00Z
Autonomy: L1 — implement, commit, push feature branches, open PRs; human merges.
Product: Kyzen AI Visibility Intelligence.
Repository: kmkirk83/kyzen.

## Reconciliation
- Current main baseline: 6a46bb508122d5af087d1667096a7144d0fe1031.
- PR #75 integrity work transplanted onto a new branch from current main, excluding its older dashboard file.
- Latest main dashboard/sidebar was preserved as the redesign base.
- Active branch: feat/kyzen-ui-revamp-reconciled.
- Active PR: #76 https://github.com/kmkirk83/kyzen/pull/76.
- PR #75 closed as superseded, not merged.
- Branch is 6 commits ahead of main and 0 behind at last comparison.
- No direct push to main; no autonomous merge.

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
- Mobile viewport screenshot QA remains pending; browser installation was unavailable in the original desktop environment, and a Puppeteer Chrome install is being attempted separately.
- Competitor share-of-voice, citation-domain intelligence, prompt-level tracking, and trend/action workflows still need tenant-scoped aggregation endpoints and UI wiring; not yet claimed complete.
- Full local `npm run build` not rerun because it performs `prisma db push`; Vercel preview build is the external build verification path.


## Latest QA findings (2026-12-14)
- Mobile viewport QA at 390px exposed horizontal overflow from the off-canvas menu and help popovers; mobile-only overflow clipping and right-aligned tooltip bounds were added in `a66b859`.
- CI test isolation required unsetting `DATABASE_URL` rather than setting it to an empty string, because the environment schema correctly rejects an explicitly empty value. The workflow test command is being corrected to `unset DATABASE_URL && npm run test`.
- Preview `dpl_3UXGG1qcZFjz5Bi2daGaam3XyW9w` for commit `a61207b` reached READY. Actual mobile viewport capture confirmed the dashboard loads and stacks the signal cards at narrow width; final no-overflow verification awaits the CSS-fix preview.


## Intelligence data services (2026-12-14)
- Added tenant-scoped `GET /api/intelligence` aggregations for live-provider competitor share of voice, citation-domain frequency, tracked prompt mention rates, 30-day trend points, and evidence-backed optimization actions.
- Mock-provider runs remain visible in the prompt run counts but are excluded from competitor share-of-voice, citation-domain claims, and live trend history. The API returns explicit empty states when live evidence or competitor configuration is missing.
- Added dashboard panels for competitor comparison, citation domains, prompt tracking, trend history, and action workflows. Raw provider responses are not returned by the intelligence endpoint.
- Pending CI and preview verification for the new intelligence route and dashboard panels.

- Added a route regression test that proves tenant scoping and that mock runs cannot inflate competitor share-of-voice, citation domains, or live prompt/trend metrics.
