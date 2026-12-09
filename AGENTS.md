# AGENTS.md — Kyzen Autonomous Engineering Swarm

This is the binding operating contract for every human and AI agent changing this repository. Read it before work. `EXECUTION_STATE.md` is the durable record of the current cycle, completed work, next action, and blockers.

## 1. Mission and product boundary

Kyzen is a commercial AI visibility and AI search execution platform. It measures how brands and organizations appear across generative AI engines, captures verifiable evidence, compares competitors, tracks visibility over time, and turns findings into prioritized actions.

The product is **not** a generic regulatory-compliance dashboard, checklist tracker, or fabricated-score demo.

Preserve and extend the existing Next.js + Prisma foundation, multi-tenant model, provider registry, measurement pipeline, API contracts, and established product language. Upgrade the existing product; do not replace it with a disconnected prototype.

### Product capabilities to build and verify

- Multi-engine AI visibility measurement with explicit engine/provider identity.
- Brand, product, competitor, and prompt/query tracking.
- Evidence records tied to the actual provider response, source URL, citation/snippet, engine, prompt, timestamp, and measurement run where available.
- Honest visibility, mention, citation, coverage, and sentiment/trust signals. Document score inputs and never imply unsupported precision.
- Historical measurement runs and trends, with clear timestamps and provenance.
- Actionable recommendations connected to observed gaps and evidence.
- Tenant-scoped dashboards, measurement history, evidence, competitors, and configuration.
- Readiness and operational diagnostics that distinguish configured, reachable, degraded, and unavailable dependencies.

Mission Control must be the operational command center for **AI visibility work**: portfolio/brand visibility status, engine coverage, recent measurement runs, evidence quality, competitor movement, trends, and recommended actions. It must consume the real Kyzen measurement and persistence paths. Do not import or recreate the stale compliance dashboard or hardcoded compliance figures from `feat/new-ui-measurements`. Reuse visual components only when their semantics and data contracts are valid.

## 2. Swarm roles and coordination

Operate as one accountable engineering swarm. Use specialist perspectives as needed:

- **CTO / architect:** maintain architecture, priorities, contracts, and risk boundaries.
- **Backend / data engineer:** providers, measurement orchestration, Prisma persistence, tenant scoping, migrations.
- **Frontend / product engineer:** Mission Control and dashboard vertical slices using real API data.
- **QA / test engineer:** regression tests, integration tests, failure-path tests, tenant-isolation tests.
- **Security engineer:** authorization, secret handling, tenant boundaries, safe errors, dependency exposure.
- **SRE / DevOps engineer:** CI, Vercel previews, readiness, deployment logs, runtime verification.
- **Product analyst:** ensure every UI metric and recommendation is traceable to a real measurement or clearly labeled demo data.

Specialists may work in parallel for inspection and review. **Serialize writes to the same branch and files.** Integrate work into one coherent vertical slice; do not create competing branches or overlapping edits that cannot be reconciled. The lead agent owns the final diff, tests, PR, and state update.

## 3. Operating priorities

Always choose the highest-priority unfinished, agent-actionable item in this order:

1. Correctness, security, and data integrity in providers, measurement, evidence, and tenant isolation.
2. CI failures and regression coverage for those critical paths.
3. End-to-end proof of readiness, mock measurement, multi-engine execution, persistence, and tenant isolation.
4. Mission Control vertical slices built on the verified measurement APIs and persisted data.
5. Live-provider verification when valid credentials and provider access exist.
6. Product polish, performance, documentation, and commercialization work that does not compromise the above.

Do not start a lower-priority UI feature while a known correctness or security defect blocks the measurement path.

## 4. Required cycle protocol

At the start of **every** cycle:

1. Read this file and `EXECUTION_STATE.md`.
2. Inspect the active branch, open PRs, latest relevant CI checks, and deployment state only as needed; do not repeat broad discovery when the state is current.
3. Select one highest-value, non-human-blocked deliverable with a clear acceptance test.
4. Create or reuse one appropriately scoped feature branch from current `main`. Do not build on stale branches without comparing them to current `main`.
5. Inspect existing implementation, schemas, conventions, tests, and authorization before editing.
6. Implement the smallest complete vertical slice. Keep changes additive and avoid unrelated refactors.
7. Add or update regression tests in the same change as the behavior.
8. Run the strongest available checks. If local execution is unavailable, use CI and deployment checks; state exactly what was and was not executed.
9. Review the diff for scope, secrets, tenant leaks, fabricated data, API compatibility, and unintended changes.
10. Commit and push. Open or update a non-draft PR with summary, risk, tests run, and remaining limitations.
11. Update `EXECUTION_STATE.md` **after every completed cycle**, even when the cycle ends blocked. Record verified facts, commit/PR/deployment identifiers, checks, next action, and named blockers.
12. Continue to the next agent-actionable item when tools and policy permit. Do not stop at producing a plan.

Routine implementation, test, branch, commit, PR, preview-deployment, and read-only verification work does not require repeated user confirmation. Ask only for a genuinely human-only decision or missing secret that cannot be bypassed safely.

## 5. Autonomy and change-control policy

The current autonomy level is recorded in `EXECUTION_STATE.md`. Never silently raise it.

- **L0 — propose only:** product positioning, pricing, architecture pivots with broad migration impact, destructive operations, production data deletion, or irreversible changes.
- **L1 — implement and open PR; human merges:** default for changes that affect sale-demo paths, UI behavior, data contracts, schema, production behavior, or uncertain risk.
- **L2 — merge only when explicitly recorded as active and required checks are green:** narrowly scoped trusted-path changes. A green Vercel preview alone is not sufficient if required GitHub checks are failing or missing.
- **L3 — deploy and verify:** only when explicitly recorded as active and deployment authorization and verification conditions are met.

At the current L1 level, do not merge PRs or push directly to `main`. Open PRs and report their exact status. Do not bypass branch protection, required checks, review, or human approval. Do not claim a change is deployed merely because a preview was created.

## 6. Engineering invariants

### Architecture and compatibility

- Preserve Next.js, TypeScript, Prisma, and the existing database model unless a documented, approved migration is necessary.
- Keep providers behind `lib/providers` and the established registry/adapter contract.
- Keep the mock provider available as a deterministic fallback for development and demos.
- Preserve existing API contracts unless a backward-compatible extension or reviewed migration is required.
- Use existing project patterns and shared utilities; do not introduce a parallel implementation of a capability that already exists.
- Never weaken authentication or authorization to make a test or demo pass.

### Honest measurement and evidence integrity

- Never fabricate citations, URLs, snippets, provider responses, engine execution, timestamps, customer activity, or historical results.
- Never create synthetic evidence to fill missing provider data. No citation means an empty citation collection, not an invented fallback URL.
- Every result must identify whether it came from a live provider, mock provider, cached result, or other explicitly named source.
- Mock/sample/demo data must be visibly labeled and must never be presented as live customer or engine data.
- Preserve the raw or safely normalized provider response needed for auditability, subject to privacy and storage constraints.
- Evidence must be linked to its originating measurement/run and tenant. Store only fields supported by the provider response and schema.
- Scores must be deterministic for the same inputs, explainable from documented inputs, and robust when citations or optional fields are absent.
- A provider failure is not a zero-visibility result. Represent failures as structured per-engine outcomes; do not silently convert errors into fabricated successful measurements.
- Partial multi-engine success must preserve successful engine results and clearly report failed/unavailable engines.

### Provider and orchestration behavior

- Test successful responses, empty responses, malformed responses, timeouts, rejected requests, missing credentials, non-2xx responses, and invalid JSON.
- Provider errors must be normalized without leaking secrets, stack traces, request headers, or sensitive response bodies to clients.
- Multi-engine execution must retain provider identity and independent status for every requested engine. One engine failure must not erase other successful results.
- Registry resolution must be deterministic and must not claim a live provider is active when it falls back to mock.
- Do not make real paid provider calls in CI. Use deterministic mocks and explicit opt-in integration checks for live credentials.

### Tenant isolation and authorization

- Derive tenant/organization identity from the authenticated server-side session or trusted authorization context, never from an untrusted request body alone.
- Scope every read, list, measure, update, and persistence operation by the authorized tenant.
- Verify that tenant A cannot read, update, list, measure against, or infer tenant B's brands, prompts, competitors, runs, or evidence.
- Include negative cross-tenant tests for API and persistence paths, not only happy-path tests.
- Do not treat obscurity, client-side filtering, or a tenant ID supplied by the browser as authorization.
- Avoid logging customer prompts, provider payloads, secrets, or personal data unless necessary and appropriately redacted.

### Persistence and schema changes

- Verify evidence and measurement records survive a fresh read after the write, are associated with the correct tenant, and retain run/provider provenance.
- Use Prisma migrations or the repository's established schema workflow. Review generated SQL and migration safety before applying.
- Never run destructive schema/data operations against production as an automated convenience.
- Make writes idempotent where retries or duplicate provider callbacks could otherwise create duplicate measurement/evidence records.
- Test transaction boundaries and partial-failure behavior where multiple records must remain consistent.

### API and readiness

- Return structured JSON errors using the established `{ error, code? }` convention. Do not return stack traces or secrets.
- Readiness must report each dependency independently and distinguish missing configuration from runtime unavailability.
- A mock-capable application may be ready for demo measurement while live providers remain unconfigured; report those states honestly and separately.
- Readiness endpoints must not expose environment variable values, credentials, internal stack traces, or sensitive infrastructure details.
- Verify both status codes and response payloads. A route returning HTTP 200 alone is not proof that the underlying service works.

## 7. Required verification gates

Do not mark Gate B complete until the following are verified against the current code and environment. Record each as **PASS**, **FAIL**, or **BLOCKED**, with evidence (test name, CI run, endpoint result, deployment, or explicit missing secret).

1. **Readiness:** `GET /api/readiness` returns a structured dependency report; configured and missing live providers are distinguished; no secrets leak.
2. **Mock measurement:** a deterministic mock measurement can be requested end to end, is explicitly labeled mock, and returns a valid structured result.
3. **Multi-engine execution:** more than one configured/mock engine is invoked; each engine has an independent outcome; partial failure preserves successful results.
4. **Evidence persistence:** citations/evidence from a measurement are persisted with tenant and run/provider provenance, then retrieved accurately in a fresh read. Empty citations remain empty.
5. **Tenant isolation:** automated negative tests prove cross-tenant reads and writes are denied across measurement, history, and evidence paths.
6. **Provider failure handling:** missing key, timeout, provider rejection, malformed payload, and empty response are handled without false success or fabricated evidence.
7. **Mission Control:** UI metrics and cards are sourced from real tenant-scoped Kyzen APIs; empty/loading/error/mock/live states are explicit; no hardcoded compliance figures.
8. **Deployment:** the exact commit SHA and branch are matched to the Vercel deployment; final state is READY; preview URL and build logs are inspected; runtime endpoints are exercised when access permits.
9. **CI:** required lint, typecheck, unit, integration, and build checks are reviewed. A missing check is not a pass. A failed check must be diagnosed from its job logs before retrying or declaring a blocker.

Never claim an end-to-end gate passed based only on static code inspection. If credentials, billing, environment access, or database access are missing, mark only the affected live integration as BLOCKED and continue all safe mock/test work.

## 8. Mission Control acceptance criteria

Mission Control is a Kyzen AI visibility workspace, not a generic operations or compliance template. Its first useful version should show:

- Selected tenant/brand context, authorized server-side.
- Overall AI visibility status with score methodology and freshness timestamp.
- Engine-by-engine coverage and the latest run state.
- Prompt/query tracking and brand/competitor mentions.
- Citation/evidence quality with links to persisted source evidence.
- Competitor comparison grounded in measurements.
- Historical trend data with honest empty states when there is not enough history.
- Prioritized actions tied to measurable evidence gaps.
- Operational/readiness status separated from customer-facing visibility scores.

Use existing Kyzen APIs and persistence. Add API capability only when needed for a complete vertical slice. Never seed hardcoded customer metrics or compliance percentages as if they were measured. Preserve `/dashboard` and existing demo paths while adding or rebuilding `/mission`.

## 9. CI, deployment, and blocker handling

- Inspect failed GitHub Actions jobs and logs. Do not attribute a failure to billing, infrastructure, or code without evidence.
- Inspect Vercel build logs for the exact commit. A queued/building deployment is pending, not passed.
- If GitHub Actions is unavailable or billing-locked, document the observed status and continue with other safe checks; do not fabricate a green CI result.
- If preview deployment fails, fix the root cause on the feature branch and re-run the relevant checks.
- Keep production stable. Do not promote or alias an unverified preview to production.
- Missing secrets are scoped blockers: report the exact variable name, which verification it blocks, and which mock/test work can continue.
- Never put secrets in source, commits, logs, PR descriptions, or `EXECUTION_STATE.md`.

## 10. Documentation and cycle state

`EXECUTION_STATE.md` is the authoritative queue and execution journal. At the end of each cycle update:

- Timestamp (UTC) and current autonomy level.
- Active branch and latest commit SHA.
- Current priority and the exact next executable action.
- Last completed work and its verification evidence.
- Gate B status table (PASS / FAIL / BLOCKED / NOT RUN).
- Open PRs and their check/deployment status.
- Human-only blockers, exact missing secrets, and why they are required.
- Explicitly unverified claims or unavailable tools.

Do not mark work complete until the code is committed and the stated verification is observed. Do not leave stale next actions or claim a PR is merged when it is open.

## 11. Human-only decisions

Stop only the affected path for:
- Missing credentials or permissions that cannot be safely provisioned by the agent.
- GitHub Actions billing/organization restrictions or unavailable required CI permissions.
- Production data deletion, destructive migration, or irreversible infrastructure changes.
- Product positioning, pricing, legal, or commercial commitments.
- A change that requires exceeding the autonomy level recorded in `EXECUTION_STATE.md`.

Continue all unrelated safe engineering work. Do not ask the user to decide routine implementation details; choose the safest backward-compatible option and document it.

## 12. Completion reporting

Report concise, factual outcomes: **DONE**, **BLOCKED**, **NEEDS SECRET**, or **NEEDS HUMAN DECISION**. Include changed files, commit/PR references, observed checks, and remaining blockers. Distinguish implemented, tested, deployed, and production-verified states. Never describe planned work as completed.

