#!/usr/bin/env bash
# S23 checks: build and e2e in Chromium and WebKit (title 18 three times; the S17 cases and the earlier UX1 and secrecy
# cases of S14-S16 pass), vitest titles 1-17 and every base vitest title passed, the one new string, frozen paths, the
# rules sections, earlier tests kept, the shots, the laptop layout and phone text sizes, contrast, the DOM counts and
# visible text, and the source rules. Titles and the string are read from plans/S23/plan.md and fa.json, so this file
# holds no Persian text. Every node block ends with a crash guard, so a crash cannot read as ok.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S23: $1"; }
ok() { echo "ok: S23: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"
shots=plans/S23/shots

# The planned test titles, numbered as in the plan's "Tests first" section; 18 expands {a|b|c} to the three themes.
titles_js='
import { readFileSync } from "node:fs";
export function planTitles() {
  const whole = readFileSync("plans/S23/plan.md", "utf8");
  const from = whole.indexOf("## Tests first");
  const plan = whole.slice(from, whole.indexOf("\n## ", from + 5));
  const out = {};
  for (const m of plan.matchAll(/^(\d+)\. `(.+?)`(?: \(\u00d73\))?$/gm)) {
    const n = Number(m[1]);
    if (n < 1 || n > 18) continue;
    out[n] = m[2].includes("{a|b|c}") ? ["a", "b", "c"].map((t) => m[2].replace("{a|b|c}", t)) : [m[2]];
  }
  return out;
}
export const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
export function junit(file) {
  const xml = readFileSync(file, "utf8");
  const cases = [];
  for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
    const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
    for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
      cases.push({ file, project, name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(inner) });
    }
  }
  return cases;
}
'
mkdir -p reports
printf '%s\n' "$titles_js" >reports/s23-titles.mjs

# 1. Build; e2e @S23, then the S17 cases and the earlier UX1 and secrecy cases of S14 to S16, in both browsers.
npm run --silent build >/tmp/s23-build.log 2>&1 || { tail -20 /tmp/s23-build.log; fail "npm run build"; }
rm -f reports/e2e.xml reports/e2e-s23-a.xml
awake npm run --silent e2e -- --grep "@S23" >/tmp/s23-e2e.log 2>&1 || { tail -40 /tmp/s23-e2e.log; fail "npm run e2e (S23)"; }
[ -f reports/e2e.xml ] && cp reports/e2e.xml reports/e2e-s23-a.xml
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep "@S17|\[UX1\].*@S1[456]|\[SECRECY:.*@S1[456]" >/tmp/s23-e2e2.log 2>&1 || { tail -40 /tmp/s23-e2e2.log; fail "npm run e2e (S17, and UX1 and secrecy of S14-S16)"; }
out="$(node --input-type=module -e '
import { existsSync } from "node:fs";
import { planTitles, junit } from "./reports/s23-titles.mjs";
const cases = [];
for (const file of ["reports/e2e-s23-a.xml", "reports/e2e.xml"]) {
  if (!existsSync(file)) { console.log(`${file} missing`); continue; }
  cases.push(...junit(file));
}
const all = planTitles();
const titles = all[18] ?? [];
if (titles.length !== 3) console.log(`expected title 18 three times, found ${titles.length}`);
for (const title of titles) {
  const hits = cases.filter((c) => c.name.includes(title) && c.name.includes("@S23"));
  const bad = hits.filter((c) => !c.passed);
  const projects = new Set(hits.filter((c) => c.passed).map((c) => c.project));
  if (bad.length) console.log(`e2e not passed: ${title.slice(0, 100)} (${bad.map((c) => c.project).join(", ")})`);
  else if (!(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not run and passed in both browsers: ${title.slice(0, 100)}`);
}
const earlier = cases.filter((c) => c.file === "reports/e2e.xml");
if (!earlier.some((c) => /@S17/.test(c.name))) console.log("no S17 case ran");
if (!earlier.some((c) => /\[UX1\]/.test(c.name))) console.log("no earlier UX1 case ran");
if (!earlier.some((c) => /\[SECRECY:/.test(c.name))) console.log("no earlier secrecy case ran");
for (const c of cases) if (!c.passed) console.log(`e2e not passed: ${c.name.slice(0, 100)} (${c.project})`);
' 2>&1)" || fail "check crashed"
report "$out" "e2e title 18 passed in Chromium and WebKit in every theme; every S17 case and earlier UX1 and secrecy case that ran passed"

# 2. reports/vitest.xml holds titles 1-17, all passed, and every vitest title present at the base commit, all passed.
out="$(BASE="$base" node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { planTitles, decode } from "./reports/s23-titles.mjs";
if (!existsSync("reports/vitest.xml")) { console.log("reports/vitest.xml missing (run npm test)"); process.exit(0); }
const xml = readFileSync("reports/vitest.xml", "utf8");
const cases = [];
for (const [, attrs, body = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
  cases.push({ name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(body) });
}
const need = (t) => {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t.slice(0, 100)}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t.slice(0, 100)}`);
};
const all = planTitles();
for (let n = 1; n <= 17; n++) { const t = all[n]?.[0]; if (!t) console.log(`plan title ${n} not found`); else need(t); }
// Every literal test title in the vitest files at the base commit.
const files = execFileSync("git", ["ls-tree", "-r", "--name-only", process.env.BASE, "tests/"], { encoding: "utf8" }).split("\n").filter((f) => f.endsWith(".test.ts") && !f.startsWith("tests/helpers/lint-fixtures/"));
const lit = /\btest(?:\.\w+)?\(\s*(\x27(?:[^\x27\\]|\\.)*\x27|"(?:[^"\\]|\\.)*")\s*,/g;
let n = 0;
for (const f of files) {
  const src = execFileSync("git", ["show", `${process.env.BASE}:${f}`], { encoding: "utf8" });
  for (const m of src.matchAll(lit)) { n++; need(m[1].slice(1, -1).replace(/\\(.)/g, "$1")); }
}
if (n < 300) console.log(`only ${n} vitest titles found at the base commit`);
' 2>&1)" || fail "check crashed"
report "$out" "vitest titles 1-17 and every vitest title of the base commit passed"

# 3. fa.json: exactly one new key, god.end.reveal, with the table text; every other key unchanged; strings used exist;
# data-latin is only name or address.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
const walk = (d) => readdirSync(d).flatMap((n) => { const f = path.join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const has = (key) => key.split(".").reduce((o, p) => (o && typeof o === "object" ? o[p] : undefined), fa) !== undefined;
for (const f of walk("src/client").filter((x) => /\.(tsx?|html)$/.test(x))) {
  const text = readFileSync(f, "utf8");
  for (const m of text.matchAll(/\bt\(\s*["\x27]([\w.]+)["\x27]/g)) if (!has(m[1])) console.log(`${f}: t("${m[1]}") is not in fa.json`);
  for (const m of text.matchAll(/\bk="([\w.]+)"/g)) if (!has(m[1])) console.log(`${f}: k="${m[1]}" is not in fa.json`);
  for (const m of text.matchAll(/data-latin=["{]*["\x27]?([\w-]+)/g)) if (!["name", "address"].includes(m[1])) console.log(`${f}: data-latin="${m[1]}" is neither name nor address`);
}
const flat = (node, key, into) => { if (typeof node === "string") into[key] = node; else for (const [k, v] of Object.entries(node)) flat(v, key ? `${key}.${k}` : k, into); return into; };
const old = flat(JSON.parse(execFileSync("git", ["show", `${process.env.BASE}:src/client/fa.json`], { encoding: "utf8" })), "", {});
const now = flat(fa, "", {});
const plan = readFileSync("plans/S23/plan.md", "utf8");
const table = plan.slice(plan.indexOf("## New Persian strings"));
const rows = [...table.matchAll(/^\| `([\w.]+)` \| ([^|]+?) \|/gm)];
if (rows.length !== 1 || rows[0][1] !== "god.end.reveal") console.log(`expected one table row, god.end.reveal; found ${rows.map((r) => r[1]).join(", ")}`);
const want = rows[0]?.[2];
for (const [k, v] of Object.entries(old)) if (now[k] !== v) console.log(`fa.json ${k} changed or was removed since the base commit`);
const added = Object.keys(now).filter((k) => !(k in old));
if (added.length !== 1 || added[0] !== "god.end.reveal") console.log(`new fa.json keys: ${added.join(", ") || "none"} (expected god.end.reveal only)`);
if (now["god.end.reveal"] !== want) console.log("fa.json god.end.reveal is not the table text");
' 2>&1)" || fail "check crashed"
report "$out" "one new string, god.end.reveal, with the table text; every other key unchanged; strings used exist; data-latin is name or address"

# 4. Frozen since the base commit.
frozen=(src/engine/night src/engine/day src/engine/cards src/engine/recap.ts content assets tests/helpers tests/review)
while IFS= read -r f; do
  case "$f" in src/server/game/room.ts) ;; *) frozen+=("$f") ;; esac
done < <(git ls-files src/server; git ls-files -o --exclude-standard src/server)
while IFS= read -r f; do
  case "$f" in src/client/god/*|src/client/fa.json|src/client/themes/recap/rows.ts|src/client/themes/recap/recap.css) ;; *) frozen+=("$f") ;; esac
done < <(git ls-files src/client; git ls-files -o --exclude-standard src/client)
while IFS= read -r f; do
  case "$f" in docs/design/rules.md|docs/architecture/architecture.md) ;; *) frozen+=("$f") ;; esac
done < <(git ls-files docs; git ls-files -o --exclude-standard docs)
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
arch="$(git diff -U0 "$base" -- docs/architecture/architecture.md | grep -E '^[-+]' | grep -vE '^(\+\+\+|---) ')"
want_arch="$(printf '%s\n%s' '-| End | `GameEnded{winner}` |' '+| End | `GameEnded{winner}`, `RecapRevealed{}` |')"
if [ -n "$arch" ] && [ "$arch" != "$want_arch" ]; then out="${out:+$out$'\n'}architecture.md changed beyond the End events row"; fi
[ "$arch" = "$want_arch" ] || out="${out:+$out$'\n'}architecture.md End events row is not the planned one"
report "$out" "engine night/day/cards and recap.ts, server but room.ts, client but god, fa.json and the recap rows and CSS, content, assets, helpers, review and docs but rules.md and the one architecture row untouched"

# 5. rules.md changes only inside R16, R19 and R34, and each has a Change from spec line naming S23.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const split = (s) => { const out = {}; const parts = s.split(/^(?=### )/m); for (const p of parts) { const id = p.match(/^### (R\d+)\b/)?.[1] ?? `pre:${Object.keys(out).length}`; out[id] = p; } return out; };
const old = split(execFileSync("git", ["show", `${process.env.BASE}:docs/design/rules.md`], { encoding: "utf8" }));
const now = split(readFileSync("docs/design/rules.md", "utf8"));
const ids = new Set([...Object.keys(old), ...Object.keys(now)]);
for (const id of ids) {
  if (["R16", "R19", "R34"].includes(id)) continue;
  if (old[id] !== now[id]) console.log(`rules.md ${id} changed`);
}
for (const id of ["R16", "R19", "R34"]) {
  if (!now[id]) { console.log(`rules.md has no ${id}`); continue; }
  if (old[id] === now[id]) console.log(`rules.md ${id} was not changed`);
  const change = now[id].match(/\*\*Change from spec:\*\*[\s\S]*?(?=\n\n|$)/)?.[0] ?? "";
  if (!/S23/.test(change)) console.log(`rules.md ${id}: the Change from spec line does not name S23`);
}
' 2>&1)" || fail "check crashed"
report "$out" "rules.md changed only in R16, R19 and R34, each naming S23 in its Change from spec line"

# 6. Every e2e title at the base is still there word for word; no earlier e2e or vitest file changed (the one pinned
# command count in game-schemas.test.ts may only go from 38 to 39, the new command).
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const files = execFileSync("git", ["ls-tree", "--name-only", process.env.BASE, "tests/e2e/"], { encoding: "utf8" }).split("\n").filter((f) => f.endsWith(".spec.ts"));
const lit = /\btest(?:\.\w+)?\(\s*(\x27(?:[^\x27\\]|\\.)*\x27|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)\s*,/g;
let n = 0;
for (const f of files) {
  const old = execFileSync("git", ["show", `${process.env.BASE}:${f}`], { encoding: "utf8" });
  let now = "";
  try { now = readFileSync(f, "utf8"); } catch { console.log(`${f} is gone`); continue; }
  for (const m of old.matchAll(lit)) { n++; if (!now.includes(m[1])) console.log(`${f}: title lost: ${m[1].slice(0, 90)}`); }
}
if (n < 100) console.log(`only ${n} titles found at the base commit`);
const earlier = execFileSync("git", ["ls-tree", "-r", "--name-only", process.env.BASE, "tests/"], { encoding: "utf8" }).split("\n").filter((f) => /^tests\/e2e\//.test(f) || f.endsWith(".test.ts"));
const changed = execFileSync("git", ["diff", "--name-only", process.env.BASE, "--", ...earlier], { encoding: "utf8" }).split("\n").filter(Boolean);
for (const f of changed) {
  if (f === "tests/protocol/game-schemas.test.ts") {
    const d = execFileSync("git", ["diff", "-U0", process.env.BASE, "--", f], { encoding: "utf8" }).split("\n").filter((l) => /^[-+]/.test(l) && !/^(\+\+\+|---) /.test(l));
    const want = ["-  expect(Object.keys(ENGINE_PAYLOADS).length + FILLED_COMMANDS.length).toBe(38);", "+  expect(Object.keys(ENGINE_PAYLOADS).length + FILLED_COMMANDS.length).toBe(39);"];
    if (JSON.stringify(d) !== JSON.stringify(want)) console.log(`${f} changed beyond the command count`);
    continue;
  }
  console.log(`earlier test file changed: ${f}`);
}
' 2>&1)" || fail "check crashed"
report "$out" "every earlier e2e title is still there; no earlier e2e or vitest file changed but the command count"

# 7. The 12 S23 shots exist for B, -a and -c, and so do the six base images.
out="$(for t in "" -a -c; do
  for s in god-phone-end-reveal god-phone-end-revealed player-phone-end-recap-revealed public-tv-recap-revealed; do
    [ -s "$shots/$s$t.png" ] || echo "$shots/$s$t.png missing"
  done
done
for b in god-phone god-tv player-phone player-tv public-phone public-tv; do [ -s "$shots/$b.png" ] || echo "$shots/$b.png missing"; done)"
report "$out" "the 12 S23 shots and the six base images exist"

# 8. Layout: the revealed laptop pages inside 1280x720, text 20 px or more, at most 6 lines a column, no row past its
# column; no phone text under 15 px in the S23 player and God states.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const dir = "plans/S23/shots";
const read = (f) => { if (!existsSync(`${dir}/${f}`)) { console.log(`${dir}/${f} missing`); return []; } return JSON.parse(readFileSync(`${dir}/${f}`, "utf8")); };
const fit = (e) => {
  if (e.viewport.width !== 1280 || e.viewport.height !== 720) console.log(`${e.name} was not measured at 1280x720`);
  if (e.bottom > 720) console.log(`${e.name}: bottom ${e.bottom}`);
  if (e.scrollHeight > 720) console.log(`${e.name}: scrollHeight ${e.scrollHeight}`);
  for (const s of e.small) console.log(`${e.name}: text under 20 px: ${s}`);
  if (!e.lines.length || e.lines.some((x) => x < 1 || x > 6)) console.log(`${e.name}: lines per column ${e.lines.join(",")}`);
  if (!Array.isArray(e.cols) || e.cols.length !== e.lines.length) console.log(`${e.name}: no per-column measure`);
  for (const c of e.cols ?? []) {
    if (c.itemsBottom > c.bottom + 0.5) console.log(`${e.name}: ${c.round} rows end at ${c.itemsBottom}, its frame at ${c.bottom}`);
    if (e.footTop === null || c.bottom > e.footTop + 0.5) console.log(`${e.name}: ${c.round} ends at ${c.bottom}, the footer starts at ${e.footTop}`);
  }
};
const recap = read("layout-recap.json").filter((e) => /^public-tv-recap-revealed/.test(e.name));
for (const t of ["", "-a", "-c"]) if (!recap.some((e) => e.name === `public-tv-recap-revealed${t}`)) console.log(`no layout for public-tv-recap-revealed${t}`);
recap.forEach(fit);
const pages = read("layout-recap-pages-revealed.json");
for (const theme of ["a", "b", "c"]) {
  const runs = pages.filter((e) => e.theme === theme);
  const n = runs[0]?.pages ?? 0;
  if (!runs.length || runs.length !== n) console.log(`revealed endRecap in theme ${theme}: ${runs.length} pages measured of ${n}`);
  if (n < 4) console.log(`revealed endRecap in theme ${theme}: only ${n} pages`);
}
pages.forEach(fit);
const phone = read("layout-s23.json");
for (const t of ["", "-a", "-c"]) for (const s of ["god-phone-end-reveal", "god-phone-end-revealed", "player-phone-end-recap-revealed"]) if (!phone.some((e) => e.name === `${s}${t}`)) console.log(`no phone text measure for ${s}${t}`);
for (const e of phone) for (const s of e.small) console.log(`${e.name}: phone text under 15 px: ${s}`);
' 2>&1)" || fail "check crashed"
report "$out" "the revealed laptop pages fit 1280x720 with text 20 px or more and 1 to 6 lines a column; no S23 phone text under 15 px"

# 9. Contrast: no S23 shot of any theme has an entry below 4.5:1.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const dir = "plans/S23/shots";
const measured = new Map();
for (const f of ["contrast-a.json", "contrast-b.json", "contrast-c.json"]) {
  if (!existsSync(`${dir}/${f}`)) { console.log(`${dir}/${f} missing`); continue; }
  for (const e of JSON.parse(readFileSync(`${dir}/${f}`, "utf8"))) measured.set(e.name, e);
}
for (const t of ["", "-a", "-c"]) for (const s of ["god-phone-end-reveal", "god-phone-end-revealed", "player-phone-end-recap-revealed", "public-tv-recap-revealed"]) {
  const e = measured.get(`${s}${t}`);
  if (!e) { console.log(`no contrast measure for ${s}${t}`); continue; }
  if (e.checked < 10) console.log(`${s}${t}: only ${e.checked} texts measured`);
  for (const l of e.low) console.log(`${s}${t}: ${l.ratio}:1 for ${l.color} on ${l.background} (${l.text})`);
}
' 2>&1)" || fail "check crashed"
report "$out" "every S23 shot in every theme is at least 4.5:1"

# 10. dom-s23.json: the revealed room states hold a Dizziness row and a void row; the S17 room recap states hold
# neither; the button is on the reveal state and gone after. visible-text.json: the reveal states show the new string;
# no pre-end shot shows a role name.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const dir = "plans/S23/shots";
if (!existsSync(`${dir}/dom-s23.json`)) { console.log(`${dir}/dom-s23.json missing`); process.exit(0); }
const dom = JSON.parse(readFileSync(`${dir}/dom-s23.json`, "utf8"));
const get = (n) => { const e = dom.find((x) => x.name === n); if (!e) console.log(`no DOM count for ${n}`); return e; };
for (const t of ["", "-a", "-c"]) {
  for (const n of [`player-phone-end-recap-revealed${t}`, `public-tv-recap-revealed${t}`]) {
    const e = get(n);
    if (e && (e.dizziness < 1 || e.void < 1)) console.log(`${n}: ${e.dizziness} Dizziness rows, ${e.void} void rows`);
  }
  for (const n of [`player-phone-end-recap${t}`, `public-tv-recap${t}`]) {
    const e = get(n);
    if (e && (e.dizziness !== 0 || e.void !== 0)) console.log(`${n}: ${e.dizziness} Dizziness rows, ${e.void} void rows before the reveal`);
  }
  const r = get(`god-phone-end-reveal${t}`);
  if (r && r.reveal !== 1) console.log(`god-phone-end-reveal${t}: ${r.reveal} reveal buttons`);
  const d = get(`god-phone-end-revealed${t}`);
  if (d && d.reveal !== 0) console.log(`god-phone-end-revealed${t}: ${d.reveal} reveal buttons`);
}
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const text = fa.god.end.reveal;
const vt = existsSync(`${dir}/visible-text.json`) ? JSON.parse(readFileSync(`${dir}/visible-text.json`, "utf8")) : (console.log("visible-text.json missing"), []);
const find = (view, size, state) => vt.find((x) => x.view === view && x.size === size && x.state === state);
for (const t of ["", "-a", "-c"]) {
  const e = find("god", "phone", `end-reveal${t}`);
  if (!e) console.log(`no rendered text for god-phone-end-reveal${t}`);
  else if (!e.texts.includes(text)) console.log(`god-phone-end-reveal${t} does not show the reveal button text`);
  const d = find("god", "phone", `end-revealed${t}`);
  if (d && d.texts.includes(text)) console.log(`god-phone-end-revealed${t} still shows the reveal button text`);
}
const names = Object.values(JSON.parse(readFileSync("content/roles.json", "utf8"))).map((r) => r.name_fa);
const quiet = [];
for (const t of ["", "-a", "-c"]) {
  for (const s of ["role-card", "day-turn", "day-last10", "day-other", "day-silenced", "card", "card-published", "out", "night"]) quiet.push(["player", "phone", `${s}${t}`]);
  for (const s of ["day-speaking", "day-challenge", "day-challenge-alone", "day-twelve", "day-twelve-speaking", "day-twenty", "day-tally", "day-outcome", "midday", "lottery", "lottery-flipped", "card", "night"]) quiet.push(["public", "tv", `${s}${t}`]);
}
let seen = 0;
for (const [view, size, state] of quiet) {
  const e = find(view, size, state);
  if (!e) continue;
  seen++;
  for (const n of names) if (e.texts.some((x) => x.includes(n))) console.log(`${view}-${size}-${state} shows a role name: ${n}`);
}
if (seen < 30) console.log(`only ${seen} pre-end shots found to check`);
' 2>&1)" || fail "check crashed"
report "$out" "the revealed room states show the pick and the void row, the S17 ones neither; the button shows before the reveal only; no pre-end shot shows a role name"

# 11. Source: fullRecap only inside the ended branch on the revealed side; the changed client files have no locale API,
# dialog, physical CSS, infinite, animation or transition over 4 s; new theme-C colour rules are scoped to the day; no
# Persian outside fa.json in added lines.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
for (const f of ["src/views/player.ts", "src/views/public.ts"]) {
  const s = readFileSync(f, "utf8");
  const start = s.indexOf("if (game.ended) {");
  let end = -1;
  if (start >= 0) { let depth = 0; for (let i = s.indexOf("{", start); i < s.length; i++) { if (s[i] === "{") depth++; else if (s[i] === "}" && --depth === 0) { end = i; break; } } }
  const uses = [...s.matchAll(/fullRecap\(/g)].map((m) => m.index);
  if (!uses.length) console.log(`${f}: fullRecap is never used`);
  for (const i of uses) {
    if (start < 0 || i < start || i > end) console.log(`${f}: fullRecap used outside the ended branch`);
    const line = s.slice(s.lastIndexOf("\n", i) + 1, s.indexOf("\n", i));
    if (!/game\.ended\.revealed\s*\?\s*fullRecap\(/.test(line)) console.log(`${f}: fullRecap not on the revealed side: ${line.trim()}`);
  }
  const sets = [...s.matchAll(/\.recap\s*=/g)].map((m) => m.index);
  for (const i of sets) if (start < 0 || i < start || i > end) console.log(`${f}: recap is set outside the ended branch`);
}
const changed = execFileSync("git", ["diff", "--name-only", process.env.BASE, "--", "src/client"], { encoding: "utf8" }).split("\n").filter((f) => f && existsSync(f));
const secs = (v) => (v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000);
for (const f of changed) {
  const raw = readFileSync(f, "utf8");
  const text = raw.replace(/\/\*[\s\S]*?\*\//g, "");
  if (/\.(tsx?)$/.test(f)) {
    if (/Intl\.|toLocaleString/.test(text)) console.log(`${f}: locale API`);
    if (/(^|[^A-Za-z0-9_])(confirm|alert)\(/m.test(text)) console.log(`${f}: browser dialog`);
    if (/marginLeft|marginRight|paddingLeft|paddingRight/.test(text)) console.log(`${f}: physical style`);
  }
  if (f.endsWith(".css")) {
    if (/\binfinite\b/.test(text)) console.log(`${f}: infinite`);
    for (const m of text.matchAll(/(?:^|[;\s{])(animation|transition)(?:-duration)?\s*:\s*([^;}]+)/g)) {
      for (const t of m[2].match(/\b[\d.]+m?s\b/g) ?? []) if (secs(t) > 4000) console.log(`${f}: ${m[1]} of ${t}`);
    }
  }
}
const diff = execFileSync("git", ["diff", "-U0", process.env.BASE, "--", "src"], { encoding: "utf8" });
let file = "";
let rule = "";
for (const line of diff.split("\n")) {
  const h = line.match(/^\+\+\+ b\/(.+)$/); if (h) { file = h[1]; continue; }
  if (!line.startsWith("+") || line.startsWith("+++")) continue;
  const t = line.slice(1);
  if (!file.endsWith("fa.json") && /[\u0600-\u06ff]/.test(t)) console.log(`${file}: Persian text added outside fa.json`);
  if (!file.endsWith(".css")) continue;
  if (/(^|[\s;{])(margin|padding|border)-(left|right)|(^|[\s;{])(left|right)\s*:|text-align:\s*(left|right)|float:\s*(left|right)/.test(t)) console.log(`${file}: a physical CSS property was added: ${t.trim()}`);
  if (/(^|[\s;{])transition\s*:/.test(t) && !/transition:\s*none/.test(t)) console.log(`${file}: a transition was added: ${t.trim()}`);
  if (/\{\s*$/.test(t) || /,\s*$/.test(t)) rule += t;
  if (/\bcolor\s*:/.test(t) && /data-theme=.c.|data-layout=.c./.test(rule) && !/html:not\(\[data-night\]\)/.test(rule)) console.log(`${file}: a theme-C colour rule not scoped with html:not([data-night]): ${rule.trim().slice(0, 90)}`);
  if (/\}\s*$/.test(t)) rule = "";
}
' 2>&1)" || fail "check crashed"
report "$out" "fullRecap only on the revealed side of the ended branch; changed client files clean; theme-C colour rules scoped; no Persian outside fa.json"

[ "$fails" -eq 0 ] || { echo "FAIL: S23 checks ($fails)"; exit 1; }
echo "ok: S23 checks"
