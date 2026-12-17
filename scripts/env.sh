# Sourced by the scripts: finds Node even when the shell was started before PATH was updated.
command -v node >/dev/null 2>&1 || export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
