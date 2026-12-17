#!/usr/bin/env bash
# Proves each check can fail, and for the right reason. Works in a throwaway copy of the workflow files.
set -uo pipefail
src="$(cd "$(dirname "$0")/.." && pwd)"
. "$src/scripts/env.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp -R "$src/scripts" "$src/.claude" "$src/.gitignore" "$tmp/"
rm -f "$tmp/.claude/settings.local.json"
cd "$tmp" || exit 1
printf 'integrity\n' > scripts/checks/armed
git init -q -b main . && git config user.email t@t && git config user.name t && git config commit.gpgsign false
git add -A && git commit -qm base

fails=0
expect() { # expect <pass|fail> <text in output> <label> <command...>
  local want="$1" text="$2" label="$3" out code; shift 3
  out="$("$@" 2>&1)"; code=$?
  if { [ "$want" = pass ] && [ $code -eq 0 ]; } || { [ "$want" = fail ] && [ $code -ne 0 ]; }; then
    grep -qF -- "$text" <<<"$out" && { echo "ok   $label"; return; }
  fi
  echo "BAD  $label (wanted $want with '$text', exit $code)"; echo "$out" | sed 's/^/       /'; fails=1
}
reset() { git checkout -q . && git clean -qfdx; }
check() { node "scripts/checks/global/$1.mjs" "${2:-S1}"; }

expect pass "PASS: tweak" "clean tree verifies" bash scripts/verify.sh tweak
expect fail "no checks defined" "step without checks" bash scripts/verify.sh S99

# integrity
echo "# x" >> scripts/checks/global/secrecy.mjs
expect fail "gate file changed" "edited global check" check integrity tweak; reset
printf '' > scripts/checks/armed
expect fail "check disarmed: integrity" "disarmed check" bash scripts/verify.sh tweak; reset
mkdir -p plans/S1 app other; printf '**Owned paths:** app/\n' > plans/S1/plan.md
git add -A; git commit -qm plan
printf 'S1\n%s\napp/\n' "$(git rev-parse HEAD)" > plans/ACTIVE
echo 1 > app/a.js
expect pass "ok: integrity" "change inside owned paths" check integrity
echo 1 > other/b.js
expect fail "outside the step's owned paths: other/b.js" "change outside owned paths" check integrity
git reset -q --hard HEAD~1; reset

# toolchain, rules-coverage, secrecy
report() { # report <case-xml...>
  mkdir -p reports; printf '<testsuites><testsuite>%s</testsuite></testsuites>' "$*" > reports/junit.xml
}
expect fail "no package.json" "toolchain armed without project" check toolchain
cat > package.json <<'JSON'
{"scripts":{"typecheck":"true","lint":"true","test":"mkdir -p reports && cp result.xml reports/"}}
JSON
echo '<testsuites><testcase name="a"/></testsuites>' > result.xml
expect pass "ok: toolchain" "toolchain green" check toolchain
echo '<testsuites></testsuites>' > result.xml
expect fail "no passed test case" "toolchain with no tests" check toolchain
sed -i '' 's/"lint":"true"/"lint":"false"/' package.json
expect fail "npm run lint" "lint error" check toolchain; reset

mkdir -p docs/design docs/plan
printf '### R1 — win\n### R2 — tie\n' > docs/design/rules.md
printf '## Step S1 — a\n**Rules:** R1, R2\n' > docs/plan/implementation-plan.md
report '<testcase name="[R1] a"/><testcase name="x > y [R2] b"></testcase>'
expect pass "ok: rules-coverage" "all rules tested" check rules-coverage
report '<testcase name="[R1] a"/>'
expect fail "R2 has no test" "rule without test" check rules-coverage
report '<testcase name="[R1] a"/><testcase name="[R2] b"><skipped/></testcase>'
expect fail "R2 has a failing or skipped test" "skipped rule test" check rules-coverage

report '<testcase name="[SECRECY:player] a"/><testcase name="[SECRECY:public] b"/>'
expect pass "ok: secrecy" "secrecy tests pass" check secrecy
report '<testcase name="[SECRECY:player] a"/>'
expect fail "no [SECRECY:public] test" "missing public leak test" check secrecy
report '<testcase name="[SECRECY:player] a"><failure/></testcase><testcase name="[SECRECY:public] b"/>'
expect fail "[SECRECY:player] test failing" "failing leak test" check secrecy; reset

# strings and assets
expect fail "there is no fa.json" "strings armed without string file" check strings-static
mkdir -p web; echo '{"start":"شروع {name}"}' > web/fa.json; echo 'export const n = "۰۱۲";' > web/app.js
expect pass "ok: strings-static" "Persian only in fa.json" check strings-static
echo 'const t = "شروع";' >> web/app.js
expect fail "Persian text outside the string file" "hard-coded Persian" check strings-static
echo 'export const n = 1;' > web/app.js; echo '{"start":"Start"}' > web/fa.json
expect fail 'English in "start"' "English in fa.json" check strings-static
expect pass "ok: offline" "no external assets" check offline
echo '@import "https://fonts.googleapis.com/x";' > web/a.css
expect fail "external address fonts.googleapis.com" "external font in source" check offline
rm web/a.css; mkdir -p dist; echo '<script src="//cdn.example.com/x.js"></script>' > dist/index.html
expect fail "external address cdn.example.com" "external script in build" check offline; reset

# screenshots and rendered text
cat > package.json <<'JSON'
{"scripts":{"shots":"node shots.js"}}
JSON
cat > shots.js <<'JS'
const fs = require('fs'), d = process.env.SHOTS_DIR, views = ['player', 'god', 'public'];
for (const v of views) for (const s of ['phone', 'tv']) if (!(process.env.DROP === v + s)) fs.writeFileSync(`${d}/${v}-${s}.png`, 'x');
fs.writeFileSync(`${d}/visible-text.json`, JSON.stringify(views.map((view) => ({ view, size: 'tv', texts: [process.env.TEXT || 'سلام'] }))));
JS
expect pass "ok: screenshots" "all views captured" check screenshots
expect pass "ok: strings-rendered" "Persian on screen" check strings-rendered
expect fail "missing screenshot(s)" "missing view" env DROP=godtv node scripts/checks/global/screenshots.mjs S1
TEXT=Start check screenshots >/dev/null
expect fail "English on screen" "English on screen" check strings-rendered; reset

# document gate, plan, tweak
expect fail "docs/design/ux-spec.md does not exist" "arch gate without design" bash scripts/check-gate.sh arch
mkdir -p docs/design docs/plan
printf '**Status:** Draft\n### UX1 — a\n' > docs/design/ux-spec.md
printf '**Status:** Approved 2026-01-01\n### R1 — a\n' > docs/design/rules.md
expect fail "ux-spec.md is not approved" "arch gate with draft" bash scripts/check-gate.sh arch
sed -i '' 's/Draft/Approved 2026-01-01/' docs/design/ux-spec.md
expect pass "PASS: gate arch" "arch gate approved" bash scripts/check-gate.sh arch
{
  printf '**Latest implemented step:** (none)\n**Latest completed wave:** (none)\n'
  for s in 'Deadline and cut order' 'Traced facts' 'Design decisions' 'Step matrix' 'Out of scope' 'Global rules'; do printf '## %s\n' "$s"; done
  printf '### T1\n### D1\n## Step S1 — a\n**Milestone:** M1\n**Tier:** core\n**Rules:** R1\n**UX:** UX1\n**Owned paths:** a/\n'
  printf '**Arms:** toolchain, screenshots, strings-static, strings-rendered, offline, rules-coverage, secrecy\n'
  for f in Goal 'In scope' 'Out of scope' 'Mandatory reading' Tasks Acceptance Verification 'Human check'; do printf '**%s.** x\n' "$f"; done
  printf -- '- [ ] x\n'
} > docs/plan/implementation-plan.md
expect pass "1 rules and 1 UX" "complete plan" bash scripts/check-plan.sh
printf '### R2 — b\n' >> docs/design/rules.md
expect fail "R2 is not assigned" "unassigned rule" bash scripts/check-plan.sh
printf '### UX2 — b\n' >> docs/design/ux-spec.md
expect fail "UX2 is not assigned" "unassigned UX decision" bash scripts/check-plan.sh; reset

mkdir -p web; echo 1 > web/x.css
expect pass "PASS: tweak" "harmless tweak" bash scripts/check-tweak.sh
mkdir -p docs/design; echo x > docs/design/rules.md
expect fail "use /build-step" "tweak touching rules" bash scripts/check-tweak.sh
reset; echo '{}' > package.json; printf 'docs/design/rules.md\n' > scripts/protected-paths
expect fail "lists no code paths" "protected paths not filled" bash scripts/check-tweak.sh; reset

# Stop hook
printf 'exit 1\n' > scripts/checks/DEMO.sh
gate() { echo "$1" | bash scripts/gate.sh; }
expect pass "" "hook idle without ACTIVE" gate '{}'
mkdir -p plans; printf 'DEMO\nHEAD\n' > plans/ACTIVE
expect pass '"decision":"block"' "hook blocks a failing step" gate '{}'
[ -z "$(gate '{"last_assistant_message":"BLOCKED: need a phone"}')" ] && echo "ok   BLOCKED: line passes" || { echo "BAD  BLOCKED: line"; fails=1; }
expect pass '"decision":"block"' "BLOCKED mentioned mid-line still blocks" gate '{"last_assistant_message":"not BLOCKED: yet"}'
gate '{"stop_hook_active":true}' >/dev/null; gate '{"stop_hook_active":true}' >/dev/null # retries 2 and 3
expect pass "still fails after 3 retries" "hook gives up after 3" gate '{"stop_hook_active":true}'
reset

# agent and skill frontmatter
for f in .claude/agents/*.md .claude/skills/*/SKILL.md; do
  head="$(awk 'NR==1&&$0!="---"{exit} /^---$/{n++; next} n==1{print} n==2{exit}' "$f")"
  case "$f" in
    .claude/agents/*) keys="name description model effort tools" ;;
    *) keys="name description disable-model-invocation" ;;
  esac
  for k in $keys; do grep -q "^$k: ." <<<"$head" || { echo "BAD  $f lacks $k"; fails=1; }; done
done
[ $fails -eq 0 ] && echo "PASS: selftest" || echo "FAIL: selftest"
exit $fails
