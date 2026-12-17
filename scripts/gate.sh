#!/usr/bin/env bash
# Hook entry point for gate.mjs.
dir="$(cd "$(dirname "$0")" && pwd)"
. "$dir/env.sh"
exec node "$dir/gate.mjs"
