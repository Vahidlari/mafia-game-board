#!/usr/bin/env bash
# S3 checks: every planned engine test passed, the engine's reason keys match the plan's Persian string table,
# no impure code under src/engine/, and eslint.config.js changed only by adding names to the engine purity list.
# Typecheck, lint and tests already ran in the toolchain check.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S3: $1"; }
ok() { echo "ok: S3: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Every test name from the plan's "Tests first" matches a passed testcase in reports/vitest.xml.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
if (!existsSync("reports/vitest.xml")) { console.log("reports/vitest.xml missing"); process.exit(0); }
const xml = readFileSync("reports/vitest.xml", "utf8");
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const cases = [];
for (const [, attrs, body = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
  const name = decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? "");
  cases.push({ name, passed: !/<(failure|error|skipped)\b/.test(body) });
}
const titles = [
  "[R30] automatic dealing: the introduction night has one mafia step, no inputs, then day 1",
  "[R30] manual with Doctor, Detective and Godfather: mafia, then Godfather, Doctor, Detective",
  "[R30] after the introduction night nobody has died and no use is spent",
  "[R31] automatic dealing gives every seated player exactly one role, together the deal list",
  "[R31] manual: 3 of 4 mafia tapped gives \"mafia: 3 of 4\" and day 1 is refused",
  "[R31] manual: Doctor tapped on P then Q is reported as tapped twice",
  "[R31] manual: the registered role is the player\x27s role",
  "[R31] manual: a correction after day 1 is a RoleRegistered event in the log",
  "[R31] untapped players are Simple citizens, tapped mafia without a special role are Simple mafia",
  "[R32] 8 players with 4 mafia is refused (mafia equal to citizens)",
  "[R32] 12 players with 4 mafia and only Simple roles is accepted",
  "[R32] 12 players with 2 mafia is accepted with the warning \"usually 4 mafia for 12 players\"",
  "[R32] Bodyguard without Godfather is accepted with a warning",
  "[R32] 21 players is refused",
  "[R32] refused: no mafia",
  "[R32] refused: 5 players",
  "[R32] refused: a special role chosen twice",
  "[R32] refused: more roles than players",
  "[R32] refused: Detective before Joker in the night order",
  "[R32] warning: Joker without Detective",
  "[R32] warning: Dr. Lecter without Professional",
  "[R32] 6 and 20 players are accepted",
  "[R32] 12 players with 3 or 5 mafia get no mafia-count warning",
  "[R33] tapping C, A, F, B, E, D makes C seat 1 and D seat 6",
  "[R33] moving B from seat 4 to seat 2 shifts the seats in between",
  "[A1] fold equals step-by-step evolve for a 12-player lobby-to-deal game; folding twice is deep-equal",
  "[A1] decide and evolve never mutate their input",
  "[A1] the same seed deals the same roles and deck; another seed deals differently",
  "[A1] a refused command returns no events",
  "[A1] night, day and card commands are refused with notYet",
  "[UX13] theme changes until dealing and is refused after",
  "[UX3] a partial seat order is kept and dealing waits for every player",
  "[UX8] a duplicate name or a second claim of one profile is refused",
  "[UX8] releasing a claim keeps the player without a phone",
  "[R32] a lobby or settings change after confirming needs a new confirm",
  "[A2] roles.ts matches the Role data points table row by row",
  "[A2] default night order and fixed role order match rules.md",
  "[A8] lint: every src/engine file passes the purity rules",
  "[A8] lint: globalThis.Date and console in the engine fail",
  "[UX14] every reason key the engine can return is in ENGINE_KEYS",
  "winCheck basics: citizens first, mafia at equal or more, none before dealing",
];
for (const t of titles) {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t}`);
}
')"
report "$out" "every planned engine test passed"

# 2. ENGINE_KEYS and the plan's Persian string table hold the same keys (refusal.badCommand is already in fa.json).
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
const { ENGINE_KEYS } = await import(process.cwd() + "/src/engine/keys.ts");
const plan = readFileSync("plans/S3/plan.md", "utf8");
const table = new Set([...plan.matchAll(/^\|\s*`((?:refusal|warning|registration)\.[A-Za-z]+)`\s*\|\s*([^|]*?)\s*\|/gm)].map((m) => {
  if (!/[\u0600-\u06FF]/.test(m[2])) console.log(`plan table: ${m[1]} has no Persian text`);
  return m[1];
}));
if (!table.size) console.log("plan table: no string rows found in plans/S3/plan.md");
const engine = new Set(Object.entries(ENGINE_KEYS).flatMap(([group, keys]) => keys.map((k) => `${group}.${k}`)));
const already = new Set(["refusal.badCommand"]);
for (const k of engine) if (!table.has(k) && !already.has(k)) console.log(`ENGINE_KEYS has ${k}, which is not in the plan table`);
for (const k of table) if (!engine.has(k)) console.log(`plan table has ${k}, which is not in ENGINE_KEYS`);
')"
report "$out" "ENGINE_KEYS match the plan's string table"

# 3. Nothing impure under src/engine/.
out="$(grep -rnE '\bglobalThis\b|\bconsole\.|Math\.random|\bDate\b|\brequire\(|\bimport\(' src/engine/ 2>/dev/null | sed 's/^/impure: /')"
[ -d src/engine ] || out="src/engine/ missing"
report "$out" "no globalThis, console, Math.random, Date, require or dynamic import in src/engine/"

# 4. eslint.config.js: since the base commit, only names added to the engine purity no-restricted-globals list.
base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
if [ -z "$base" ]; then
  fail "plans/ACTIVE has no base commit"
else
  out="$(git diff -U0 "$base" -- eslint.config.js | node --input-type=module -e '
import { readFileSync } from "node:fs";
const diff = readFileSync(0, "utf8");
const lines = readFileSync("eslint.config.js", "utf8").split("\n");
const purity = lines.findIndex((l) => /Engine purity/.test(l));
const start = lines.findIndex((l, i) => i > purity && /no-restricted-globals/.test(l));
const end = lines.findIndex((l, i) => i > start && /^\s*\]\.map\(/.test(l));
if (purity < 0 || start < 0 || end < 0) { console.log("eslint.config.js: engine purity globals list not found"); process.exit(0); }
let next = 0;
for (const l of diff.split("\n")) {
  const h = l.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
  if (h) { next = Number(h[1]); continue; }
  if (l.startsWith("---") || l.startsWith("+++")) continue;
  if (l.startsWith("-")) console.log(`eslint.config.js: line removed: ${l.slice(1).trim()}`);
  else if (l.startsWith("+")) {
    const line = next++;
    if (!/^\+\s*\x27[A-Za-z]+\x27,$/.test(l) || line - 1 <= start || line - 1 >= end) console.log(`eslint.config.js: line ${line} is not a name added to the engine purity list: ${l.slice(1).trim()}`);
  }
}
')"
  report "$out" "eslint.config.js changed only in the engine purity list"
fi

[ "$fails" -eq 0 ] || { echo "FAIL: S3 checks ($fails)"; exit 1; }
echo "ok: S3 checks"
