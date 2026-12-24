# AGENTS.md — Kyzen executor rules

Rules for AI agents / automated executors working in this repository.
A human's instructions in the current session override this file; this file
never overrides a human. See `docs/EXECUTOR_GUARDRAILS.md` for why these
rules exist and which parts need GitHub repo settings to be enforceable.

---

## Hard rules (no exceptions for executors)

1. **PR-only. Never push to `main`.** All changes — code, docs, and
   `EXECUTION_STATE.md` updates — go on a feature branch and land through a
   pull request. No direct commits to `main`, no force-pushes, no merging
   your own PR, no admin/bypass merges. If a push to `main` is rejected,
   that is the system working: open a PR instead of routing around it.
2. **One focused PR per change.** Branch from current `main`; do not stack
   unrelated fixes. State what changed, why, and how it was verified.
3. **Verify status claims before writing them.** Claims about CI or billing
   state, deployments, live vs mock measurement, readiness, pricing, or
   sale/listing status require evidence from the current run (workflow run,
   deployment state, or live response) plus a verification date. Never copy
   a status claim forward from older docs, and never regenerate a claim that
   a previous PR removed.
4. **Retired claims stay retired.** `scripts/check-stale-claims.sh` bans
   specific stale strings (retired CI/billing and sale-readiness claims).
   If it fails on your change, fix the text — do not weaken the script. If
   reality genuinely changed, update the script and
   `docs/EXECUTOR_GUARDRAILS.md` in the same PR with dated evidence.
5. **Guardrail files need owner review.** Do not modify `AGENTS.md`,
   `CODEOWNERS`, `.github/workflows/`, `scripts/check-stale-claims.sh`, or
   `docs/EXECUTOR_GUARDRAILS.md` except in a PR whose stated purpose is that
   change.
6. **Honest measurement.** Mock/sample data is always labeled as such and
   never described as live. A configured API key is not proof of a live run;
   cite persisted live evidence (provider + count) instead.
7. **Secrets.** Never commit keys or tokens. Report `needs secret X` and
   stop that path only.

---

## Product non-negotiables

1. **Upgrade, do not rewrite** — existing `kmkirk83/kyzen` is the source of
   truth; preserve the Next.js + Prisma foundation.
2. **Additive provider registry only** — pluggable engines behind
   `lib/providers`; do not remove the mock fallback.
3. **Structured API errors** — JSON `{ error, code? }`; no stack traces to
   clients.
4. **Tenant isolation** — never cross organization boundaries in
   measure/list/persist paths.
5. **Vertical slices** — prefer one shippable path (API + wiring + errors)
   over parallel half-finished branches.
6. **Do not break the demo** — `/dashboard` and live demo paths stay working.

---

## Cycle playbook

1. Read `EXECUTION_STATE.md` for current priority and blockers. Treat its
   status claims as stale until re-verified (rule 3).
2. Pick the single highest unfinished item that is not human-blocked.
3. Implement on one feature branch; run the stale-claim check plus lint,
   typecheck, and tests relevant to the change.
4. Push the branch and open a PR (non-draft) describing change, evidence,
   and verification. **Stop there — the owner merges.**
5. Include any `EXECUTION_STATE.md` update in the same PR, with dates on
   every status claim you touch.
6. Report: PR link, CI state, and any human-only blocker (missing secret,
   repo setting, pricing/positioning decision).

## Human-only stops (valid blockers)

- Missing env secrets (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`,
  `DATABASE_URL`, Vercel tokens)
- GitHub repo settings (branch protection / rulesets — see
  `docs/EXECUTOR_GUARDRAILS.md`)
- Production destroy / data deletion
- Product positioning or pricing changes

---

## Related docs

- `docs/EXECUTOR_GUARDRAILS.md` — guardrail rationale + owner settings checklist
- `EXECUTION_STATE.md` — current priority, branches, next action
- `MASTER_BUILD_PROMPT.md` — product build intent
- `PRODUCT.md` / `SALES.md` — agency positioning and offer (asset-sale framing retired 2026-12-23; listing/outreach docs superseded)
- `docs/` — deeper specs when present
