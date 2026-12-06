# EXECUTION_STATE.md

> Single source of truth for autonomous agents.  
> **Read at start of every cycle. Update at end of every cycle.**

Last updated: 2026-12-06T08:30:00Z  
Autonomy level: **L1** (implement + PR; human merges)  
Active product: **Kyzen** (`kmkirk83/kyzen`)

---

## Current priority

**Kyzen Sprint 1 / Gate B — real multi-engine measurement foundation**

Order:
1. Land Sprint 1 E2E (provider registry + measurement wiring + API error handling)
2. Mission Control UI vertical slice (measure → score ring → evidence cards)
3. Readiness endpoint as live/mock truth gate
4. Only then: Action Center / content agents (out of scope until Gate B holds)

---

## Branch map

| Branch | Purpose | Status |
|--------|---------|--------|
| `main` | Production path | Source of truth for deploys |
| `feat/sprint1-e2e` | Providers + measurement wiring + measure/batch error handling + `multi: true` | **Ready for PR/merge** — highest priority |
| `feat/new-ui-measurements` | Mission Control UI (`/mission`, `/mission/measurements`) | Ready for PR; merge after or with E2E |
| `feat/provider-registry` | Early providers-only | Superseded by `feat/sprint1-e2e` |
| `fix/error-handling-measure-api` | API errors only | Superseded by `feat/sprint1-e2e` |
| `chore/agent-autonomy-control-plane` | This file + `AGENTS.md` | In progress |

Do **not** open new parallel feature branches until `feat/sprint1-e2e` is merged or explicitly abandoned in this file.

---

## Last completed

- Provider abstraction: `lib/providers/{types,mock,openai,anthropic,registry,index}.ts` on `feat/sprint1-e2e`
- Measurement wired to registry; `runMultiEngineMeasurement` added
- Measure + batch APIs: validation, structured errors, partial batch success, `multi: true`
- Mission UI pages under `/mission*` on `feat/new-ui-measurements` (with client error + abort handling)
- Autonomy control plane files authored (`AGENTS.md`, `EXECUTION_STATE.md`)

---

## Next concrete action

1. **Open/merge PR** for `feat/sprint1-e2e` → `main` (human merge while level is L1).
2. **Open/merge PR** for `chore/agent-autonomy-control-plane` → `main`.
3. After E2E is on `main`: either merge `feat/new-ui-measurements` or rebase it onto `main` and ship one vertical “measure from Mission UI” slice.
4. Strengthen `/api/readiness` to report `openai` / `anthropic` / `database` configured flags (no secret values).
5. Verify live demo: mock works without keys; live path works when keys present.

---

## Blockers

| Blocker | Type | Owner |
|---------|------|-------|
| PR merge requires human while autonomy is L1 | Process | Human |
| Interactive Composio PR forms may require Submit click | Tooling | Human / raise autonomy or merge via API |
| Live provider proof needs `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` in deploy env | Secret | Human |
| GitHub Actions billing lock (if still present) | Infra | Human |

No agent-owned code blocker on the Sprint 1 E2E path itself.

---

## Merge policy (current)

- **L1:** Agent opens non-draft PRs; human merges.
- When elevating to **L2:** Agent may merge `feat/*` into `main` if required checks are green and the change is on the measurement/provider path.
- Never force-push `main`.

---

## Triggers for the human

Short messages that should drive the agent:

- `run` — execute next concrete action from this file
- `unblocked OPENAI_KEY` — secret is in env; re-verify live path
- `level L2` — allow merge-on-green for trusted paths
- `pause` — stop after updating this file

Do not require “Continue” for the agent to know what to do next.

---

## Session log (append-only, brief)

- 2026-12-03..06: Sprint 1 design, provider registry, measurement wiring, API hardening, Mission UI, autonomy playbook captured.
- 2026-12-06: `AGENTS.md` + `EXECUTION_STATE.md` added on `chore/agent-autonomy-control-plane`.
