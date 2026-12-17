#!/usr/bin/env bash
# Usage: scripts/check-gate.sh <design|arch|plan|build>. Entry gate of a stage, checked on disk.
set -uo pipefail
cd "$(dirname "$0")/.."
case "${1:-}" in
  design) docs="docs/plan/master-plan.md" ;;
  arch)   docs="docs/design/ux-spec.md docs/design/rules.md" ;;
  plan)   docs="docs/design/ux-spec.md docs/design/rules.md docs/architecture/architecture.md" ;;
  build)  docs="docs/design/ux-spec.md docs/design/rules.md docs/architecture/architecture.md docs/plan/implementation-plan.md" ;;
  *) echo "usage: check-gate.sh <design|arch|plan|build>"; exit 2 ;;
esac
fails=0
for d in $docs; do
  if [ ! -f "$d" ]; then echo "FAIL: $d does not exist"; fails=1
  elif ! grep -qE '^\*\*Status:\*\* Approved [0-9]{4}-[0-9]{2}-[0-9]{2}' "$d"; then
    echo "FAIL: $d is not approved (needs a line '**Status:** Approved <date>')"; fails=1
  fi
done
[ "$fails" -eq 0 ] && echo "PASS: gate $1"
exit "$fails"
