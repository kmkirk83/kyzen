# Quality Gates — Kyzen

Derived from high-reliability-coding-mode, vibe-coding-maximizer, and design-quality-gate.

## Before opening a PR

GitHub Actions CI is the merge gate (verified running, re-verified 2026-12-26 on main 0088c5f (all check-runs success)).
Run the same gates locally first:

```bash
npm run local:ci
```

Must exit 0. Covers: npm ci → prisma generate → prisma validate → lint → typecheck → test → build.

## After UI changes

1. Confirm the default dashboard still matches the agency evaluation path.
2. Toggle to Advanced and verify circular score + denser Evidence without layout collapse on mobile.
3. Record any new design findings in `docs/DESIGN_NOTES.md`.

## After measurement / API changes

1. POST `/api/visibility/measure` with `x-organization-id` and confirm GET returns the run with `persisted: true` when Neon is available.
2. Evidence panel on `/dashboard` shows the new run.

## Commercial readiness

- Demo URLs in README and SALES.md resolve. No asset-sale ($4k–$9k/Escrow/listing) or retired CI claim claims reintroduced.
- PRODUCT.md acceptance criteria 1–5 remain true.
- No secrets in the repository.
