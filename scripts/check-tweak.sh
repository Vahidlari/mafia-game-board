#!/usr/bin/env bash
# Usage: scripts/check-tweak.sh [base]. Fails when a tweak must become a /build-step.
set -uo pipefail
cd "$(dirname "$0")/.."
base="${1:-HEAD}"
git rev-parse -q --verify "$base^{commit}" >/dev/null || { echo "FAIL: unknown base $base"; exit 1; }
protected="$(grep -vE '^[[:space:]]*(#|$)' scripts/protected-paths)"
if [ -f package.json ] && ! grep -qv '^docs/' <<<"$protected"; then
  echo "FAIL: scripts/protected-paths lists no code paths, so this cannot be judged"; exit 1
fi
fails=0
while IFS= read -r file; do
  [ -n "$file" ] || continue
  while IFS= read -r prefix; do
    if [ -n "$prefix" ] && [[ "$file" == "$prefix"* ]]; then
      echo "FAIL: protected path changed, use /build-step: $file"; fails=1
    fi
  done <<<"$protected"
done < <(git diff --name-only --no-renames "$base"; git ls-files --others --exclude-standard)
[ "$fails" -eq 0 ] && echo "PASS: tweak stays off protected paths"
exit "$fails"
