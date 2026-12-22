#!/usr/bin/env bash
# S26 checks: build and e2e in Chromium and WebKit (titles 1-7 and the earlier night cases), the fa.json strings, the
# paths that must not change, the earlier tests and the layout of God's confirm button. Titles and strings are read
# from plans/S26/plan.md, so this file holds no Persian text. Every node block ends with a crash guard, so a crash
# cannot read as ok.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S26: $1"; }
ok() { echo "ok: S26: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || { fail "plans/ACTIVE has no base commit"; exit 1; }

mkdir -p reports
cat >reports/s26-lib.mjs <<'JS'
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
export const BASE = process.env.BASE;
export const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
export const lines = (s) => s.split("\n").filter(Boolean);
export const atBase = (f) => git("show", `${BASE}:${f}`);
const plan = () => readFileSync("plans/S26/plan.md", "utf8");
const section = (head) => {
  const whole = plan();
  const from = whole.indexOf(head);
  return whole.slice(from, whole.indexOf("\n## ", from + 5));
};
export function planTitles() {
  const out = {};
  for (const m of section("## Tests first").matchAll(/^(\d+)\. `(.+?)`$/gm)) out[Number(m[1])] = m[2];
  return out;
}
export const planStrings = () =>
  new Map([...section("## New and changed Persian strings").matchAll(/^\| `([\w.]+)`(?: \(changed\))? \| (.+?) \|/gm)].map((m) => [m[1], m[2]]));
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
export function junit(file) {
  const xml = readFileSync(file, "utf8");
  const cases = [];
  for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
    const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
    for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
      cases.push({ project, name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(inner) });
    }
  }
  return cases;
}
JS
export BASE="$base"

# 1. Build; the S26 e2e titles 1-7 and the earlier night cases, in both browsers.
npm run --silent build >/tmp/s26-build.log 2>&1 || { tail -20 /tmp/s26-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep "@S26|@S11|@S13" >/tmp/s26-e2e.log 2>&1 || { tail -40 /tmp/s26-e2e.log; fail "npm run e2e"; }
out="$(node --input-type=module -e '
import { existsSync } from "node:fs";
import { planTitles, junit } from "./reports/s26-lib.mjs";
if (!existsSync("reports/e2e.xml")) { console.log("reports/e2e.xml missing"); process.exit(0); }
const cases = junit("reports/e2e.xml");
const all = planTitles();
for (let n = 1; n <= 7; n++) {
  if (!all[n]) { console.log(`plan title ${n} not found`); continue; }
  for (const project of ["chromium", "webkit"]) {
    const hits = cases.filter((c) => c.project === project && c.name.endsWith(all[n]));
    if (!hits.length) console.log(`title ${n} did not run in ${project}`);
    else if (!hits.every((c) => c.passed)) console.log(`title ${n} not passed in ${project}`);
  }
}
for (const c of cases) if (!c.passed) console.log(`e2e not passed: ${c.name.slice(0, 110)} (${c.project})`);
for (const tag of ["@S11", "@S13"]) for (const project of ["chromium", "webkit"]) {
  if (!cases.some((c) => c.project === project && c.name.includes(tag))) console.log(`no ${tag} case ran in ${project}`);
}
' 2>&1)" || fail "check crashed"
report "$out" "e2e titles 1-7 and every earlier case that ran passed in Chromium and WebKit"

# 2. fa.json: exactly two new keys and one changed value, with the text of the plan's table; everything else equals the base.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
import { atBase, planStrings } from "./reports/s26-lib.mjs";
const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const old = new Map(flat(JSON.parse(atBase("src/client/fa.json"))));
const now = new Map(flat(JSON.parse(readFileSync("src/client/fa.json", "utf8"))));
const want = planStrings();
if ([...want.keys()].sort().join() !== "god.night.confirmNoShot,god.night.confirmShot,god.setup.fastHint") console.log(`the plan table gives ${[...want.keys()].join(", ")}`);
for (const [k, v] of want) if (now.get(k) !== v) console.log(`fa.json ${k} is not the text of the plan`);
for (const k of now.keys()) if (!old.has(k) && !["god.night.confirmShot", "god.night.confirmNoShot"].includes(k)) console.log(`fa.json: unplanned key ${k}`);
for (const [k, v] of old) if (k !== "god.setup.fastHint" && now.get(k) !== v) console.log(`fa.json: ${k} changed or gone`);
' 2>&1)" || fail "check crashed"
report "$out" "fa.json holds the two new keys and the one changed value; the rest equals the base"

# 3 and 4. Paths that must equal the base, and the earlier tests.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
import { atBase, BASE, git, lines } from "./reports/s26-lib.mjs";
const changed = [...new Set([...lines(git("diff", "--name-only", "--no-renames", BASE)), ...lines(git("ls-files", "-o", "--exclude-standard"))])];
const frozen = [/^src\/(?!client\/(god\/|fa\.json$))/, /^content\//, /^assets\//, /^docs\/design\//, /^tests\/(engine|views|protocol|fixtures|review)\//, /^src\/client\/god\/(fast\.ts|night\/fast\.ts|Intro\.tsx)$/];
for (const f of changed) if (frozen.some((r) => r.test(f))) console.log(`changed, must equal the base: ${f}`);
const edited = ["tests/e2e/god-night.spec.ts", "tests/e2e/god-day.spec.ts", "tests/e2e/god-morning.spec.ts"];
for (const f of lines(git("ls-tree", "-r", "--name-only", BASE, "tests/e2e/"))) if (changed.includes(f) && !edited.includes(f)) console.log(`earlier test file changed: ${f}`);
const count = (s, pick) => { const m = new Map(); for (const l of pick(s)) m.set(l, (m.get(l) ?? 0) + 1); return m; };
const expects = (s) => s.split("\n").map((x) => x.trim()).filter((x) => x.includes("expect("));
const titles = (s) => [...s.matchAll(/\btest(?:\.\w+)?\(\s*(\x27(?:[^\x27\\]|\\.)*\x27|"(?:[^"\\]|\\.)*")\s*,/g)].map((m) => m[1]);
for (const f of edited) {
  for (const [what, pick] of [["expect line", expects], ["test title", titles]]) {
    const now = count(readFileSync(f, "utf8"), pick);
    const old = count(atBase(f), pick);
    if (!old.size) console.log(`${f}: no ${what} found at the base`);
    for (const [l, n] of old) if ((now.get(l) ?? 0) < n) console.log(`${f}: a ${what} is missing: ${l.slice(0, 110)}`);
  }
}
' 2>&1)" || fail "check crashed"
report "$out" "the frozen paths equal the base; earlier tests unchanged but for the three planned files, with every title and expect line kept"

# 5. layout-s26.json, written by this verify's screenshots.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
import { LONG_NAMES } from "./tests/e2e/s26-helpers.ts";
const dir = "plans/S26/shots";
if (!existsSync(`${dir}/layout-s26.json`)) { console.log("layout-s26.json missing"); process.exit(0); }
const rows = JSON.parse(readFileSync(`${dir}/layout-s26.json`, "utf8"));
const want = ["god-phone-night-shot", "god-phone-night-shot-a", "god-phone-night-shot-c", "god-phone-night-no-shot"];
if (rows.length !== 4) console.log(`${rows.length} states in layout-s26.json, expected 4`);
for (const name of want) {
  if (!existsSync(`${dir}/${name}.png`)) console.log(`${name}.png missing`);
  const e = rows.find((x) => x.name === name);
  if (!e) { console.log(`no layout for ${name}`); continue; }
  const { button: b, labelBox: l, viewport: v } = e;
  if (v.width !== 390 || v.height !== 844) console.log(`${name}: measured at ${v.width}x${v.height}`);
  if (!(Math.abs(b.height - 62) <= 0.5)) console.log(`${name}: the button is ${b.height} px high`);
  if (b.x < 0 || b.y < 0 || b.x + b.width > v.width || b.y + b.height > v.height) console.log(`${name}: the button is outside the viewport`);
  if (l.x < b.x || l.y < b.y - 0.5 || l.x + l.width > b.x + b.width || l.y + l.height > b.y + b.height + 0.5) console.log(`${name}: the label is outside the button`);
  if (name.startsWith("god-phone-night-shot")) {
    if (e.nameLines !== 1) console.log(`${name}: the name is on ${e.nameLines} lines`);
    if (!LONG_NAMES.some((n) => e.label.includes(n))) console.log(`${name}: no 12-character name in the label`);
  }
  if (!e.label) console.log(`${name}: no label`);
  if (!(e.textPx >= 20)) console.log(`${name}: the label is ${e.textPx} px`);
  if (!(e.contrast.checked >= 1)) console.log(`${name}: the label contrast was not measured`);
  for (const low of e.contrast.low) console.log(`${name}: contrast ${low.ratio}:1`);
  if (e.scrollX) console.log(`${name}: sideways scroll`);
}
' 2>&1)" || fail "check crashed"
report "$out" "God's confirm button: 62 px, inside 390x844, label inside, name on one line, 20 px or more, contrast 4.5:1 or more, no sideways scroll"

[ "$fails" -eq 0 ] || { echo "FAIL: S26 checks ($fails)"; exit 1; }
echo "ok: S26 checks"
