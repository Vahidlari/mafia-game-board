#!/usr/bin/env bash
# S27 checks: build and e2e in Chromium and WebKit (titles 1-6 and the earlier lobby, phone and history cases), the
# fa.json strings, the paths that must not change and the layout of God's two sheets. Titles and strings are read from
# plans/S27/plan.md, so this file holds no Persian text. Every node block ends with a crash guard, so a crash cannot
# read as ok.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S27: $1"; }
ok() { echo "ok: S27: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || { fail "plans/ACTIVE has no base commit"; exit 1; }

mkdir -p reports
cat >reports/s27-lib.mjs <<'JS'
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
export const BASE = process.env.BASE;
export const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
export const lines = (s) => s.split("\n").filter(Boolean);
export const atBase = (f) => git("show", `${BASE}:${f}`);
const plan = () => readFileSync("plans/S27/plan.md", "utf8");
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
  new Map([...section("## New and changed Persian strings").matchAll(/^\| `([\w.]+)` \| (.+?) \|/gm)].map((m) => [m[1], m[2]]));
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
export function junit(file) {
  const xml = readFileSync(file, "utf8");
  const cases = [];
  for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
    const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
    const spec = head.match(/\bname="([^"]*)"/)?.[1] ?? "";
    for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
      cases.push({ project, spec, name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(inner) });
    }
  }
  return cases;
}
JS
export BASE="$base"

# 1. Build; the S27 e2e titles 1-6 and the earlier lobby, phone and history cases, in both browsers.
npm run --silent build >/tmp/s27-build.log 2>&1 || { tail -20 /tmp/s27-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep "@S27|@S9|@S10|history.spec" >/tmp/s27-e2e.log 2>&1 || { tail -40 /tmp/s27-e2e.log; fail "npm run e2e"; }
out="$(node --input-type=module -e '
import { existsSync } from "node:fs";
import { planTitles, junit } from "./reports/s27-lib.mjs";
if (!existsSync("reports/e2e.xml")) { console.log("reports/e2e.xml missing"); process.exit(0); }
const cases = junit("reports/e2e.xml");
const all = planTitles();
for (let n = 1; n <= 6; n++) {
  if (!all[n]) { console.log(`plan title ${n} not found`); continue; }
  for (const project of ["chromium", "webkit"]) {
    const hits = cases.filter((c) => c.project === project && c.name.endsWith(all[n]));
    if (!hits.length) console.log(`title ${n} did not run in ${project}`);
    else if (!hits.every((c) => c.passed)) console.log(`title ${n} not passed in ${project}`);
  }
}
for (const c of cases) if (!c.passed) console.log(`e2e not passed: ${c.name.slice(0, 110)} (${c.project})`);
for (const project of ["chromium", "webkit"]) {
  const of = cases.filter((c) => c.project === project);
  for (const tag of ["@S9", "@S10"]) if (!of.some((c) => c.name.endsWith(tag))) console.log(`no ${tag} case ran in ${project}`);
  if (!of.some((c) => c.spec.endsWith("history.spec.ts"))) console.log(`no history.spec.ts case ran in ${project}`);
}
' 2>&1)" || fail "check crashed"
report "$out" "e2e titles 1-6 and every earlier case that ran passed in Chromium and WebKit"

# 2. fa.json: exactly the three new keys of the plan's table, the old key gone; everything else equals the base.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
import { atBase, planStrings } from "./reports/s27-lib.mjs";
const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const old = new Map(flat(JSON.parse(atBase("src/client/fa.json"))));
const now = new Map(flat(JSON.parse(readFileSync("src/client/fa.json", "utf8"))));
const want = planStrings();
if ([...want.keys()].sort().join() !== "god.player.delete,god.player.deleteHold,god.profile.edit") console.log(`the plan table gives ${[...want.keys()].join(", ")}`);
for (const [k, v] of want) if (now.get(k) !== v) console.log(`fa.json ${k} is not the text of the plan`);
for (const k of now.keys()) if (!old.has(k) && !want.has(k)) console.log(`fa.json: unplanned key ${k}`);
if (now.has("god.profile.rename")) console.log("fa.json: god.profile.rename is still there");
for (const [k, v] of old) if (k !== "god.profile.rename" && now.get(k) !== v) console.log(`fa.json: ${k} changed or gone`);
' 2>&1)" || fail "check crashed"
report "$out" "fa.json holds the three new keys, god.profile.rename is gone; the rest equals the base"

# 3. Paths that must equal the base, the earlier e2e files among them.
out="$(node --input-type=module -e '
import { BASE, git, lines } from "./reports/s27-lib.mjs";
const changed = [...new Set([...lines(git("diff", "--name-only", "--no-renames", BASE)), ...lines(git("ls-files", "-o", "--exclude-standard"))])];
const frozen = [/^src\/(?!client\/(god\/|fa\.json$))/, /^content\//, /^assets\//, /^docs\/design\//, /^tests\/(engine|views|protocol|fixtures|review)\//];
for (const f of changed) if (frozen.some((r) => r.test(f))) console.log(`changed, must equal the base: ${f}`);
for (const f of lines(git("ls-tree", "-r", "--name-only", BASE, "tests/e2e/"))) if (changed.includes(f)) console.log(`earlier test file changed: ${f}`);
' 2>&1)" || fail "check crashed"
report "$out" "the frozen paths and every earlier e2e file equal the base"

# 4. layout-s27.json, written by this verify's screenshots.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const dir = "plans/S27/shots";
if (!existsSync(`${dir}/layout-s27.json`)) { console.log("layout-s27.json missing"); process.exit(0); }
const rows = JSON.parse(readFileSync(`${dir}/layout-s27.json`, "utf8"));
const want = ["player-sheet", "add-edit", "add-history"].flatMap((s) => ["", "-a", "-c"].map((t) => `god-phone-${s}${t}`));
if (rows.length !== 9) console.log(`${rows.length} states in layout-s27.json, expected 9`);
for (const name of want) {
  if (!existsSync(`${dir}/${name}.png`)) console.log(`${name}.png missing`);
  const e = rows.find((x) => x.name === name);
  if (!e) { console.log(`no layout for ${name}`); continue; }
  const { viewport: v, sheet: s } = e;
  if (v.width !== 390 || v.height !== 844) console.log(`${name}: measured at ${v.width}x${v.height}`);
  if (s.x < 0 || s.y < 0 || s.x + s.width > v.width + 0.5 || s.y + s.height > v.height + 0.5) console.log(`${name}: the sheet is outside the viewport`);
  if (e.scrollX.page || e.scrollX.sheet) console.log(`${name}: sideways scroll`);
  if (!e.names.length) console.log(`${name}: no name in the sheet`);
  for (const n of e.names) {
    if (n.lines !== 1) console.log(`${name}: ${n.name} is on ${n.lines} lines`);
    if (!n.inside) console.log(`${name}: ${n.name} is outside its tile`);
  }
  const need = name.includes("player-sheet") ? ["remove", "delete-player"] : name.includes("add-edit") ? ["edit", "delete-profile"] : ["edit"];
  for (const b of need) if (!e.buttons.some((x) => x.button === b)) console.log(`${name}: no ${b} button`);
  for (const b of e.buttons) if (!(b.height >= 55.5)) console.log(`${name}: the ${b.button} button is ${b.height} px high`);
  for (const t of e.small) console.log(`${name}: under 15 px: ${t}`);
  if (!(e.contrast.checked >= 1)) console.log(`${name}: contrast was not measured`);
  for (const low of e.contrast.low) if (!(low.el ?? "").includes("add-go")) console.log(`${name}: contrast ${low.ratio}:1 ${low.text}`);
}
' 2>&1)" || fail "check crashed"
report "$out" "the two sheets: inside 390x844, no sideways scroll, names on one line in their tiles, buttons 56 px or more, text 15 px or more, contrast 4.5:1 or more"

[ "$fails" -eq 0 ] || { echo "FAIL: S27 checks ($fails)"; exit 1; }
echo "ok: S27 checks"
