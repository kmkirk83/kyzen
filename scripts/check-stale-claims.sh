#!/usr/bin/env bash
# Stale-claim guardrail.
#
# Fails if a previously-retired status claim reappears anywhere in the repo.
# These claims were verified false/stale (GitHub Actions verified running
# 2026-12-18; asset-sale framing retired 2026-12-23) but automated executor
# runs kept regenerating them into docs. If one of these ever becomes true
# again, do not just re-add the text: update this script and
# docs/EXECUTOR_GUARDRAILS.md in the same PR, with dated evidence
# (workflow run URL / verification date) for the new claim.
#
# Excluded: this script and docs/EXECUTOR_GUARDRAILS.md, which must name the
# banned strings to document them. Both are CODEOWNERS-protected.
set -euo pipefail
cd "$(dirname "$0")/.."

patterns=(
  'billing[- ]lock(ed)?'
  'billing\.lock'
  'account (is )?locked due to a billing'
  'actions (remain|are|is) (billing[- ]locked|blocked|locked)'
  'runners are (currently )?blocked'
  'while github actions is (unavailable|billing[- ]locked)'
  'ci blocker remains'
  'blocked by account billing'
  'account-billing (block|lock)'
  'billing-blocker'
  'ready for (listing|sale)'
  'sale[- ]ready'
  'sale readiness complete'
)

fail=0
for pattern in "${patterns[@]}"; do
  # -I skips binary files; exit 1 from grep means "no match", which is good.
  if matches=$(grep -RinIE \
      --exclude-dir=.git \
      --exclude-dir=node_modules \
      --exclude-dir=.next \
      --exclude='check-stale-claims.sh' \
      --exclude='EXECUTOR_GUARDRAILS.md' \
      -e "$pattern" .); then
    echo "STALE CLAIM matched /$pattern/:"
    echo "$matches"
    fail=1
  fi
done

if [ "$fail" -ne 0 ]; then
  echo
  echo "Stale-claim check FAILED. These status claims are retired; see"
  echo "docs/EXECUTOR_GUARDRAILS.md. Correct the text instead of re-adding"
  echo "the claim, or update the guardrail in the same PR with dated evidence."
  exit 1
fi

echo "Stale-claim check passed."
