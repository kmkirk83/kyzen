# EXECUTION_STATE.md

> Single source of truth for Kyzen's autonomous engineering work. Read before every cycle and update after each cycle.

Last updated: 2026-12-13T08:52:00Z
Autonomy level: **L1** — implement, commit, push branches, open PRs; human merges.
Repository: `kmkirk83/kyzen`
Product: **Kyzen AI Visibility Intelligence** — multi-engine brand visibility measurement, evidence, competitor tracking, trends, and action execution.

## Current main baseline

- Branch: `main`
- HEAD at branch creation: `212bebe42513c45ef9090f5c4a059dade5546f62`
- Mission UI code is already present on main. Do not rebuild it from scratch or transplant the stale compliance dashboard.
- PR #73 was built on an older branch history and diverged from current main. Its changes are being carried forward on this fresh branch; do not merge PR #73.
- Never push directly to main or merge autonomously at L1.

## Current objective

Finish citation integrity, mock provenance, multi-engine failure semantics, and evidence persistence correctness. Then execute the Gate B checks against an authorized preview and verify the existing Mission UI against actual Kyzen data.

## Active work

| PR | Branch | Purpose | Status |
|---|---|---|---|
| [#71](https://github.com/kmkirk83/kyzen/pull/71) | `fix/honest-provider-citations` | Remove synthetic citations from live OpenAI/Anthropic results | Closed as superseded by #75; not merged |
| [#72](https://github.com/kmkirk83/kyzen/pull/72) | `chore/kyzen-swarm-operating-contract` | Kyzen swarm operating contract and product boundary | Open; preview previously READY |
| [#73](https://github.com/kmkirk83/kyzen/pull/73) | `test/provider-integrity-regressions` | Initial integrity branch based on stale history | Closed; superseded by PR #75, not merged |
| [#74](https://github.com/kmkirk83/kyzen/pull/74) | `main` → `design/kyzen-shell-v2` | Existing design-shell PR | Open; separate from this integrity work |
| [#75](https://github.com/kmkirk83/kyzen/pull/75) | `fix/kyzen-integrity-current-main` | Integrity fixes rebased on current main | Open; mergeable; latest exact-head Vercel deployment BUILDING |

## Changes carried forward on current-main branch

- OpenAI and Anthropic:
  - citations are extracted only from actual provider response text;
  - no synthetic fallback citations are generated;
  - 30-second request timeout;
  - HTTP status-only errors; no provider response body echo;
  - generic network/parse errors; no raw exception details.
- Mock provider:
  - response explicitly labeled `[MOCK SIMULATION]`;
  - response says it is not a live engine result;
  - citations array is empty;
  - `supportsCitations: false`.
- Provider registry:
  - rejected provider promises return generic safe errors rather than raw exception messages.
- Measurement pipeline:
  - configured database write failure now fails closed; it cannot silently report an in-memory fallback as durable persistence;
  - configured database read failures now fail closed rather than returning process-local memory data;
  - failed engines retain their per-engine error, receive zero sentinel scores and explicit non-live/no-mention evidence, and are not persisted into successful-measurement aggregates.
- Regression suites carried forward:
  - `__tests__/lib/provider-integrity.test.ts`
  - `__tests__/lib/measurement-integrity.test.ts`

## Gate B verification ledger

| Gate | Status | Evidence / limitation |
|---|---|---|
| Readiness endpoint and secret redaction | NOT RECHECKED | Historical 2026-12-10 production smoke returned 200; must re-run on current deployment |
| Deterministic mock measurement | PASS | Full Jest suite verifies explicit mock provenance and zero citations |
| Multi-engine partial failure | PASS | Full Jest suite verifies partial success, failed-engine sentinel scores, and aggregate exclusion |
| Evidence persistence/readback | PARTIAL PASS | Mocked Prisma create/readback and tenant-scoped lookup tests pass; dedicated real test DB still required |
| Tenant isolation | PARTIAL | Existing organization-scoped query logic and negative tests; route-level auth and real DB cross-tenant tests remain |
| Citation integrity | PASS | Full Jest suite verifies URL extraction/deduplication and no synthetic fallback |
| Provider failure handling | PASS | Full Jest suite verifies missing keys, HTTP errors, malformed JSON, rejection, empty response, and timeout |
| Mission UI | CODE ON MAIN; RUNTIME NOT REVERIFIED | Historical 2026-12-10 production smoke returned 404 for /mission routes despite code being on main |
| Exact-SHA Vercel build | PENDING | Latest PR #75 deployment status must be rechecked after latest commits |
| Runtime endpoint verification | NOT RUN THIS CYCLE | Must capture HTTP codes and response evidence |
| GitHub CI | BLOCKED / UNDIAGNOSED | Latest run #49096322524 failed; job record has no steps and no logs URL. Prior jobs showed runner ID 0. Exact cause remains unconfirmed. |

## Next execution queue

1. Recheck latest exact-head Vercel deployment after the override commit; smoke test readiness, health, and Mission routes again.\n2. Synchronize and commit package-lock so GitHub Actions `npm ci` works; the current lockfile mismatch remains.\n3. Plan a controlled Prisma 7 migration to eliminate the remaining high-severity Prisma config dependencies; do not force-upgrade in this PR.\n4. Diagnose GitHub Actions runner/dispatch failure; no steps/logs are available yet.\n5. Continue Gate B route-level tenant authorization, real test database persistence, and Mission UI evidence tests.
2. Verify the exact-head Vercel deployment and inspect its build events.
3. Obtain an authorized executable environment for the provider and measurement Jest suites. Run lint and typecheck too; Vercel build readiness is not a substitute for test execution.
4. Diagnose GitHub Actions runner/dispatch failure through check/workflow metadata. Do not assume billing or code failure without evidence.
5. Re-run `GET /api/readiness`, deterministic mock `POST /api/visibility/measure`, and GET evidence readback on an authorized preview. Record response codes and sanitized payloads.
6. Add route-level tests for tenant override rejection, viewer write denial, and cross-tenant read isolation.
7. Verify existing Mission UI routes and replace any static/compliance-like content with tenant-scoped visibility metrics, engine coverage, prompt/mention data, evidence, competitor movement, trends, and evidence-linked actions.
8. Verify database persistence and cross-tenant denial against a dedicated test database before marking those gates PASS.
9. Update this file after every completed or blocked cycle.

## Human-only blockers

- Live provider proof requires valid `OPENAI_API_KEY` and/or `ANTHROPIC_API_KEY` in the target environment.
- Real persistence verification requires an authorized test database. Do not run destructive tests against production data.
- PR merges and autonomy-level changes remain human-controlled at L1.

## Safety invariants

- No fabricated citations, evidence, provider results, historical measurements, timestamps, or customer activity.
- Provider failures are not zero-visibility successes; preserve independent engine outcomes and partial success.
- Never leak API keys, response bodies, authorization headers, stack traces, or sensitive provider diagnostics to clients.
- Tenant identity must come from trusted server-side auth context; every read/write must be tenant-scoped.
- Mock/sample data is explicitly labeled and never presented as live.
- Kyzen remains an AI visibility platform, not a generic compliance dashboard.
