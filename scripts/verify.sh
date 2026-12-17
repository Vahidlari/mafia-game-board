#!/usr/bin/env bash
# Usage: scripts/verify.sh <S<n>|tweak>. Runs the armed global checks, then the step's own checks.
set -uo pipefail
cd "$(dirname "$0")/.."
. scripts/env.sh
step="${1:?usage: verify.sh <S<n>|tweak>}"
[[ "$step" =~ ^(S[0-9]+|tweak|DEMO)$ ]] || { echo "FAIL: bad step id: $step"; exit 1; }
own="scripts/checks/$step.sh"
[ "$step" = tweak ] || [ -f "$own" ] || { echo "FAIL: no checks defined at $own"; exit 1; }

# Armed now, plus armed at the base commit, so removing a line does not switch a check off.
base=HEAD
[ -f plans/ACTIVE ] && base="$(sed -n 2p plans/ACTIVE)"
armed="$( { cat scripts/checks/armed; git show "${base:-HEAD}:scripts/checks/armed" 2>/dev/null; } | grep -vE '^[[:space:]]*(#|$)' | sort -u)"
# Order matters: toolchain writes reports/, screenshots writes what the later checks read.
order="integrity toolchain screenshots strings-static strings-rendered offline rules-coverage secrecy"

fails=0
for name in $armed; do
  [[ " $order " == *" $name "* ]] || { echo "FAIL: unknown armed check: $name"; fails=1; }
done
for name in $order; do
  grep -qx "$name" <<<"$armed" || continue
  node "scripts/checks/global/$name.mjs" "$step" || fails=1
done
if [ -f "$own" ]; then bash "$own" || fails=1; fi

[ "$fails" -eq 0 ] || { echo "FAIL: $step"; exit 1; }
echo "PASS: $step"
