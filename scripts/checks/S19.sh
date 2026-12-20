#!/usr/bin/env bash
# S19 checks: every planned test passed, the player and public views gain exactly `dayNumber` and `nightNumber` and
# nothing else changes in the view types, no existing view or protocol test lost an assertion, the views copy no
# state record wholesale, and the God, join and step views are untouched. Typecheck, lint and tests already ran in
# the toolchain check.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S19: $1"; }
ok() { echo "ok: S19: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"

# 1. Every planned title, and the three changed existing ones, is a passed testcase.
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
  "[S19] default first night: night 0, day 1, night 1, the morning of night 1 and day 2, day 2, on every phone and the public screen",
  "[S19] a full first night: night 1, the morning of night 1 and day 1, day 1, night 2",
  "[S19] an introduction day: day 1 has no night number; night 1, then the morning of night 1 and day 2",
  "[S19] the lobby, dealing and no game carry neither number; after End game by day the day number stays",
  "[SECRECY:player] in every fixture state every phone and the public screen carry the same two numbers, only in the night, morning and day",
  "[SECRECY:player] at night every phone\x27s view is the theme, the phase and the night number, and no God step of the night changes it",
  "[SECRECY:public] at night the public view is the theme, the phase, n and the night number, and no God step of the night changes it",
  "[SECRECY:player] at night a player view is only the theme and the phase",
  "[A3] during a whole night of God steps no phone gets a frame and the public screen gets only the night scene",
  "[A6] restart mid-night: every client reconnects to the same view",
];
// A testcase name is the title, possibly after its describe blocks ("<describe> > <title>").
for (const t of titles) {
  const hits = cases.filter((c) => c.name.startsWith(t) || c.name.includes(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t}`);
}
')"
report "$out" "every planned S19 test and the three changed existing ones passed"

# 2. Only two new view fields: PlayerView and PublicView each gain exactly dayNumber?: number and
#    nightNumber?: number and lose nothing; every other view type is unchanged.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const now = readFileSync("src/views/types.ts", "utf8");
let old = "";
try { old = execFileSync("git", ["show", `${process.env.BASE}:src/views/types.ts`], { encoding: "utf8" }); }
catch { console.log("src/views/types.ts not readable at the base commit"); process.exit(0); }
// The top-level fields of `export type <name> = { ... };` (nested braces skipped), as "name<?>: type" strings.
const fields = (raw, name) => {
  const src = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const start = src.indexOf(`export type ${name} = {`);
  if (start < 0) return null;
  let i = src.indexOf("{", start) + 1, depth = 1, line = "", out = [];
  const lines = [];
  for (; i < src.length && depth > 0; i++) {
    const ch = src[i];
    if (ch === "{" || ch === "(" || ch === "[") depth++;
    if (ch === "}" || ch === ")" || ch === "]") depth--;
    if (depth === 0) break;
    line += ch;
    if (depth === 1 && (ch === ";" || ch === "\n")) { lines.push(line); line = ""; }
  }
  lines.push(line);
  for (const l of lines) {
    const t = l.replace(/\s+/g, " ").trim().replace(/;$/, "").trim();
    if (!t) continue;
    out.push(t);
  }
  return out;
};
const nameOf = (f) => f.match(/^(\w+)\??\s*:/)?.[1] ?? f;
for (const t of ["PlayerView", "PublicView"]) {
  const a = fields(old, t), b = fields(now, t);
  if (!a || !b) { console.log(`${t} block not found`); continue; }
  for (const f of a) if (!b.includes(f)) console.log(`${t} lost or changed: ${f}`);
  const added = b.filter((f) => !a.includes(f));
  const want = ["dayNumber?: number", "nightNumber?: number"];
  for (const w of want) if (!added.includes(w)) console.log(`${t} lacks ${w}`);
  for (const f of added) if (!want.includes(f)) console.log(`${t} gained an unplanned field: ${f}`);
  if (a.some((f) => want.map(nameOf).includes(nameOf(f)))) console.log(`${t} already had a number field at the base`);
}
for (const t of ["GodView", "JoinView", "RosterEntry", "TimerView", "MorningView"]) {
  const a = fields(old, t), b = fields(now, t);
  if (!a || !b) { console.log(`${t} block not found`); continue; }
  if (JSON.stringify(a) !== JSON.stringify(b)) console.log(`${t} changed`);
}
')"
report "$out" "PlayerView and PublicView gain exactly dayNumber and nightNumber; other view types unchanged"

# 3. No assertion lost in an existing view or protocol test.
out="$(BASE="$base" node --input-type=module -e '
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
const git = (...a) => execFileSync("git", a, { encoding: "utf8" });
const files = git("ls-tree", "-r", "--name-only", process.env.BASE, "--", "tests/views", "tests/protocol").split("\n").filter((f) => /\.test\.tsx?$/.test(f));
if (!files.length) console.log("no test files at the base commit");
const norm = (l) => l.replace(/, nightNumber: \d+/g, "").replace(/, dayNumber: \d+/g, "").replace(/length === 5/g, "length === 4");
const isComment = (l) => /^\s*(\/\/|\/\*|\*)/.test(l);
const count = (s) => (s.match(/expect\(/g) ?? []).length;
for (const f of files) {
  if (!existsSync(f)) { console.log(`${f} was removed`); continue; }
  const diff = git("diff", "--no-color", "-U0", process.env.BASE, "--", f).split("\n");
  const removed = [], added = [];
  for (const l of diff) {
    if (l.startsWith("---") || l.startsWith("+++")) continue;
    if (l.startsWith("-")) removed.push(l.slice(1));
    else if (l.startsWith("+")) added.push(norm(l.slice(1)));
  }
  for (const r of removed) {
    if (!r.trim() || isComment(r)) continue;
    if (!added.includes(r)) console.log(`${f}: removed line not kept: ${r.trim()}`);
  }
  const before = count(git("show", `${process.env.BASE}:${f}`));
  const after = count(readFileSync(f, "utf8"));
  if (after < before) console.log(`${f}: expect( count fell from ${before} to ${after}`);
}
')"
report "$out" "no existing view or protocol test lost an assertion"

# 4. Views built field by field (S8 pattern).
out="$(grep -rnE '\.\.\.(state|game|g|player|p|night|day|timer|published)\b|structuredClone\(|Object\.assign\(' --include='*.ts' src/views | sed 's/^/wholesale copy: /')"
report "$out" "the views copy no state record wholesale"

# 5. God, join and step views and the test helpers untouched.
out="$( { git diff --name-only "$base" -- src/views/god.ts src/views/join.ts src/views/step.ts tests/helpers; git ls-files -o --exclude-standard -- tests/helpers; } | sort -u | sed 's/^/changed: /')"
report "$out" "God, join and step views and tests/helpers untouched"

[ "$fails" -eq 0 ] || { echo "FAIL: S19 checks ($fails)"; exit 1; }
echo "ok: S19 checks"
