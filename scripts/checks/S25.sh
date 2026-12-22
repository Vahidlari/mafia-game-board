#!/usr/bin/env bash
# S25 checks: build and e2e in Chromium and WebKit (titles 14-17 and the earlier day and secrecy cases), vitest titles
# 1-13 and every vitest title of the base commit, the two fa.json keys, the fixtures, the paths that must not change,
# the earlier tests and the layout of God's card list. Titles and strings are read from plans/S25/plan.md, so this file
# holds no Persian text. Every node block ends with a crash guard, so a crash cannot read as ok.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S25: $1"; }
ok() { echo "ok: S25: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || { fail "plans/ACTIVE has no base commit"; exit 1; }

mkdir -p reports
cat >reports/s25-lib.mjs <<'JS'
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
export const BASE = process.env.BASE;
export const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
export const lines = (s) => s.split("\n").filter(Boolean);
export const atBase = (f) => git("show", `${BASE}:${f}`);
export function planTitles() {
  const whole = readFileSync("plans/S25/plan.md", "utf8");
  const from = whole.indexOf("## Tests first");
  const plan = whole.slice(from, whole.indexOf("\n## ", from + 5));
  const out = {};
  for (const m of plan.matchAll(/^(\d+)\. `(.+?)`$/gm)) out[Number(m[1])] = m[2];
  return out;
}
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

# 1. Build; the S25 e2e titles 14-17 and the earlier day and secrecy cases, in both browsers.
npm run --silent build >/tmp/s25-build.log 2>&1 || { tail -20 /tmp/s25-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep "@S25|@S13|\[SECRECY:.*@S1[456]" >/tmp/s25-e2e.log 2>&1 || { tail -40 /tmp/s25-e2e.log; fail "npm run e2e"; }
out="$(node --input-type=module -e '
import { existsSync } from "node:fs";
import { planTitles, junit } from "./reports/s25-lib.mjs";
if (!existsSync("reports/e2e.xml")) { console.log("reports/e2e.xml missing"); process.exit(0); }
const cases = junit("reports/e2e.xml");
const all = planTitles();
for (let n = 14; n <= 17; n++) {
  if (!all[n]) { console.log(`plan title ${n} not found`); continue; }
  for (const project of ["chromium", "webkit"]) {
    const hits = cases.filter((c) => c.project === project && c.name.endsWith(all[n]));
    if (!hits.length) console.log(`title ${n} did not run in ${project}`);
    else if (!hits.every((c) => c.passed)) console.log(`title ${n} not passed in ${project}`);
  }
}
for (const c of cases) if (!c.passed) console.log(`e2e not passed: ${c.name.slice(0, 110)} (${c.project})`);
for (const tag of ["@S13", "@S14", "@S15", "@S16"]) for (const project of ["chromium", "webkit"]) {
  if (!cases.some((c) => c.project === project && c.name.includes(tag))) console.log(`no ${tag} case ran in ${project}`);
}
' 2>&1)" || fail "check crashed"
report "$out" "e2e titles 14-17 and every earlier case that ran passed in Chromium and WebKit"

# 2. reports/vitest.xml: titles 1-13 and every vitest title of the base commit, all passed.
out="$(node --input-type=module -e '
import { existsSync } from "node:fs";
import { atBase, BASE, git, junit, lines, planTitles } from "./reports/s25-lib.mjs";
if (!existsSync("reports/vitest.xml")) { console.log("reports/vitest.xml missing (run npm test)"); process.exit(0); }
const cases = junit("reports/vitest.xml");
const need = (t) => {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t.slice(0, 110)}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t.slice(0, 110)}`);
};
const all = planTitles();
for (let n = 1; n <= 13; n++) if (all[n]) need(all[n]); else console.log(`plan title ${n} not found`);
const files = lines(git("ls-tree", "-r", "--name-only", BASE, "tests/")).filter((f) => f.endsWith(".test.ts") && !f.startsWith("tests/helpers/lint-fixtures/"));
const lit = /\btest(?:\.\w+)?\(\s*(\x27(?:[^\x27\\]|\\.)*\x27|"(?:[^"\\]|\\.)*")\s*,/g;
let n = 0;
for (const f of files) for (const m of atBase(f).matchAll(lit)) { n++; need(m[1].slice(1, -1).replace(/\\(.)/g, "$1")); }
if (n < 300) console.log(`only ${n} vitest titles found at the base commit`);
for (const c of cases) if (!c.passed) console.log(`vitest not passed: ${c.name.slice(0, 110)}`);
' 2>&1)" || fail "check crashed"
report "$out" "vitest titles 1-13 and every vitest title of the base commit passed"

# 3. fa.json: exactly the two new keys with the text of the plan's table; everything else equals the base.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
import { atBase } from "./reports/s25-lib.mjs";
const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const old = new Map(flat(JSON.parse(atBase("src/client/fa.json"))));
const now = new Map(flat(JSON.parse(readFileSync("src/client/fa.json", "utf8"))));
const plan = readFileSync("plans/S25/plan.md", "utf8");
const want = new Map([...plan.slice(plan.indexOf("## New Persian strings")).matchAll(/^\| `([\w.]+)` \| (.+?) \|/gm)].map((m) => [m[1], m[2]]));
if ([...want.keys()].sort().join() !== "god.card.record,refusal.cardNotOffered") console.log(`the plan table gives ${[...want.keys()].join(", ")}`);
for (const [k, v] of want) if (now.get(k) !== v) console.log(`fa.json ${k} is not the text of the plan`);
for (const k of now.keys()) if (!old.has(k) && !want.has(k)) console.log(`fa.json: unplanned key ${k}`);
for (const [k, v] of old) if (now.get(k) !== v) console.log(`fa.json: ${k} changed or gone`);
' 2>&1)" || fail "check crashed"
report "$out" "fa.json holds exactly the two new keys; the rest equals the base"

# 4. Fixtures: every base fixture file unchanged; the builders give the committed files, the new two included.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
import { atBase, BASE, git, lines } from "./reports/s25-lib.mjs";
import * as b from "./tests/fixtures/games/build.ts";
const files = lines(git("ls-tree", "-r", "--name-only", BASE, "tests/fixtures/games/")).filter((f) => f.endsWith(".json"));
if (files.length < 22) console.log(`only ${files.length} fixture files at the base`);
for (const f of files) {
  let now = null;
  try { now = readFileSync(f, "utf8"); } catch { console.log(`${f} is gone`); continue; }
  if (now !== atBase(f)) console.log(`${f} changed`);
}
if (b.S25_FIXTURES.join() !== "cardPick,cardPickLeft") console.log(`S25_FIXTURES: ${b.S25_FIXTURES.join()}`);
let n = 0;
const same = (file, value) => { n++; if (readFileSync(file, "utf8") !== `${JSON.stringify(value, null, 1)}\n`) console.log(`the builder does not give ${file.pathname.split("/").slice(-2).join("/")}`); };
for (const build of [b.buildFixtureGames, b.buildS9FixtureGames, b.buildS10FixtureGames, b.buildS11FixtureGames, b.buildS13FixtureGames, b.buildS14FixtureGames, b.buildS17FixtureGames, b.buildS25FixtureGames]) {
  for (const [name, game] of Object.entries(build())) same(b.fixtureFile(name), game);
}
for (const [name, entry] of Object.entries(b.buildHistoryFixtures())) same(b.historyFixtureFile(name), entry);
if (n !== files.length + 2) console.log(`${n} fixtures built, expected ${files.length + 2}`);
' 2>&1)" || fail "check crashed"
report "$out" "base fixtures unchanged; the builders give every committed fixture, cardPick and cardPickLeft included"

# 5 and 6. Paths that must equal the base, and the earlier tests.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
import { atBase, BASE, git, lines } from "./reports/s25-lib.mjs";
const changed = [...new Set([...lines(git("diff", "--name-only", "--no-renames", BASE)), ...lines(git("ls-files", "-o", "--exclude-standard"))])];
const frozen = [/^src\/engine\/(events|evolve|types|recap)\.ts$/, /^src\/engine\/(night|day)\//, /^src\/engine\/cards\/(data|effects)\.ts$/, /^src\/views\//, /^src\/server\//, /^src\/client\/(?!god\/|fa\.json$)/, /^content\//, /^assets\//, /^docs\/design\//, /^tests\/views\//, /^tests\/review\//];
for (const f of changed) if (frozen.some((r) => r.test(f))) console.log(`changed, must equal the base: ${f}`);
const edited = ["tests/engine/cards/deck.test.ts", "tests/protocol/game-secrecy.test.ts"];
const existing = lines(git("ls-tree", "-r", "--name-only", BASE, "tests/engine/", "tests/protocol/", "tests/e2e/"));
for (const f of existing) if (changed.includes(f) && !edited.includes(f)) console.log(`earlier test file changed: ${f}`);
for (const f of edited) {
  const count = (s) => { const m = new Map(); for (const l of s.split("\n").map((x) => x.trim()).filter((x) => x.includes("expect("))) m.set(l, (m.get(l) ?? 0) + 1); return m; };
  const now = count(readFileSync(f, "utf8"));
  const old = count(atBase(f));
  if (old.size < 20) console.log(`${f}: only ${old.size} expect lines found at the base`);
  for (const [l, n] of old) if ((now.get(l) ?? 0) < n) console.log(`${f}: an expect line is missing: ${l.slice(0, 110)}`);
}
' 2>&1)" || fail "check crashed"
report "$out" "the frozen paths equal the base; earlier tests unchanged but for the two planned bodies, with every expect line kept"

# 7. layout-s25.json, written by this verify's screenshots.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
import { CARD_IDS } from "./src/engine/ids.ts";
const dir = "plans/S25/shots";
if (!existsSync(`${dir}/layout-s25.json`)) { console.log("layout-s25.json missing"); process.exit(0); }
const rows = JSON.parse(readFileSync(`${dir}/layout-s25.json`, "utf8"));
const left = CARD_IDS.filter((c) => c !== "finalShot" && c !== "greenPath");
const want = { "god-phone-day-card-pick": CARD_IDS, "god-phone-day-card-pick-a": CARD_IDS, "god-phone-day-card-pick-c": CARD_IDS, "god-phone-day-card-pick-left": left };
if (rows.length !== 4) console.log(`${rows.length} states in layout-s25.json, expected 4`);
for (const [name, ids] of Object.entries(want)) {
  if (!existsSync(`${dir}/${name}.png`)) console.log(`${name}.png missing`);
  const e = rows.find((x) => x.name === name);
  if (!e) { console.log(`no layout for ${name}`); continue; }
  if (e.viewport.width !== 390 || e.viewport.height !== 844) console.log(`${name}: measured at ${e.viewport.width}x${e.viewport.height}`);
  if (e.cards.map((c) => c.id).join() !== ids.join()) console.log(`${name}: cards ${e.cards.map((c) => c.id).join()}`);
  if (!e.allInside) console.log(`${name}: a card is outside the visible page`);
  for (const c of e.cards) {
    if (c.top < 0 || c.left < 0 || c.right > 390 || c.bottom > 844) console.log(`${name}: ${c.id} is outside 390x844`);
    if (!(c.height >= 56)) console.log(`${name}: ${c.id} is ${c.height} px high`);
    if (!(c.textPx >= 15)) console.log(`${name}: the name of ${c.id} is ${c.textPx} px`);
    if (!c.name) console.log(`${name}: ${c.id} has no name`);
  }
  if (new Set(e.cards.map((c) => c.top)).size !== 2) console.log(`${name}: the cards are not in two rows`);
  if (!(e.smallestText >= 15)) console.log(`${name}: text of ${e.smallestText} px`);
  if (e.cut.length) console.log(`${name}: cut names: ${e.cut.join()}`);
  if (e.scrollX) console.log(`${name}: sideways scroll`);
  if (!(e.contrast.checked >= ids.length)) console.log(`${name}: only ${e.contrast.checked} texts measured`);
  for (const l of e.contrast.low) console.log(`${name}: contrast ${l.ratio}:1 (${l.text})`);
}
' 2>&1)" || fail "check crashed"
report "$out" "God's card list: order, boxes inside 390x844, 56 px or higher, text 15 px or more, contrast 4.5:1 or more, no sideways scroll"

[ "$fails" -eq 0 ] || { echo "FAIL: S25 checks ($fails)"; exit 1; }
echo "ok: S25 checks"
