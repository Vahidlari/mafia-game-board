#!/usr/bin/env bash
# Structure and coverage of the implementation plan. Proves sections exist, not that they are true.
cd "$(dirname "$0")/.."
. scripts/env.sh
exec node scripts/check-plan.mjs "$@"
