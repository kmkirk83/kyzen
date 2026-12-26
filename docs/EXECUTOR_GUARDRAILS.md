# Executor guardrails

Why this exists: automated/nightly executor runs pushed commits directly to
`main` (bypassing review and CI gating) and repeatedly regenerated retired
status claims into the docs — most often that GitHub Actions was
"billing-locked" (verified running 2026-12-26 (check-runs on main 0088c5f: Lint/Typecheck/Test/Build, Docker Build, release, Executor guardrails — all success); CI has run green since) and
"Ready for listing" / "$4k–$9k" asset-sale framing (retired 2026-12-23 in
favor of the agency client-reporting positioning). Each regeneration had to
be found and corrected by hand. These guardrails make that class of error
fail loudly instead.

## Rules for automated executors (summary; AGENTS.md is canonical)

1. **PR-only.** Never commit or push directly to `main`. Work on a feature
   branch, open a pull request, and let the owner merge. No force-pushes, no
   merging your own PR, no admin bypass.
2. **Verify status claims before writing them.** Any claim about CI/billing
   state, deployment state, live vs mock measurement, readiness, pricing, or
   sale/listing status must carry a verification date and a source (workflow
   run, deployment, or live response) from the current run — never copied
   forward from older docs.
3. **Retired claims stay retired.** The strings banned by
   `scripts/check-stale-claims.sh` (billing-lock variants, "ready for
   listing", "sale-ready", …) must not reappear. If reality changes, update
   the script and this doc in the same PR with dated evidence.
4. **Guardrail files need owner review.** `AGENTS.md`, `CODEOWNERS`,
   `.github/workflows/`, `scripts/check-stale-claims.sh`, and this doc are
   CODEOWNERS-protected; do not weaken them in an executor PR.

## What is enforced in-repo (this PR)

- `AGENTS.md` rewritten PR-only: direct-to-`main` pushes, self-merges, and
  unverified status claims are explicitly prohibited for executors.
- `scripts/check-stale-claims.sh` fails on the retired claim strings above.
  It runs as the `Executor guardrails` job in `.github/workflows/ci.yml`
  (before the full validate job), in `npm run check`, and at the start of
  `scripts/local-ci.sh`. The script and this doc are the only exclusions,
  because they must name the banned strings.
- `CODEOWNERS` expanded from a single catch-all to explicit ownership of the
  guardrail/workflow/state files (catch-all retained).
- Stale text corrected in `README.md`, `PRODUCT.md`, `EXECUTION_STATE.md`,
  `docs/CI_WORKAROUNDS.md`, `docs/DEMO.md`, `docs/QUALITY_GATES.md`, and
  `docs/SALE_READINESS.md`.

## What still needs repo settings (owner action — not achievable in-repo)

Verified 2026-12-23: `main` has **no branch protection and no rulesets**,
so nothing technically stops a direct push today; the rules above are
instructions plus a CI tripwire, not a lock. To make PR-only real, the owner
should add a ruleset (Settings → Rules → Rulesets → New branch ruleset) or
classic branch protection for `main` with:

- [ ] Require a pull request before merging (≥1 approval)
- [ ] Require review from Code Owners
- [ ] Require status checks to pass: `Executor guardrails` and
      `Lint, Typecheck, Test, Build` (and CodeQL `analyze` if desired)
- [ ] Require branches to be up to date before merging
- [ ] Block force pushes and branch deletion
- [ ] Do not allow bypassing the above (including for administrators), or
      keep an explicit, named bypass list only
- [ ] Restrict who can push to matching refs, if using a ruleset

Until that is set, an executor with write access can still push to `main`;
the stale-claim CI job will at least turn the resulting `main` run red.
