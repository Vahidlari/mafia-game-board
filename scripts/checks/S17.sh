#!/usr/bin/env bash
# S17 checks: build and e2e in Chromium and WebKit (titles 23-32 passed, earlier UX1 and secrecy cases of S14-S16 pass),
# vitest titles 1-22 passed, strings used exist and the new keys are exactly the plan's table, frozen folders untouched,
# earlier e2e titles and spec files kept, the shots, the laptop recap layout, the visible text, and source rules.
# The planned titles and the table rows are read from plans/S17/plan.md, so this file holds no Persian text.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S17: $1"; }
ok() { echo "ok: S17: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"

# The planned test titles, numbered as in the plan ("N. `title`"); 23 and 24 expand {a|b|c} to the three themes.
titles_js='
import { readFileSync } from "node:fs";
export function planTitles() {
  const plan = readFileSync("plans/S17/plan.md", "utf8");
  const out = {};
  for (const m of plan.matchAll(/^(\d+)\. `(.+?)`(?: \(\u00d73\))?$/gm)) {
    const n = Number(m[1]);
    if (n < 1 || n > 32) continue;
    out[n] = m[2].includes("{a|b|c}") ? ["a", "b", "c"].map((t) => m[2].replace("{a|b|c}", t)) : [m[2]];
  }
  return out;
}
'
mkdir -p reports
printf '%s\n' "$titles_js" >reports/s17-titles.mjs

# 1. Build; e2e @S17, then the earlier UX1 and secrecy cases of S14 to S16, in both browsers.
npm run --silent build >/tmp/s17-build.log 2>&1 || { tail -20 /tmp/s17-build.log; fail "npm run build"; }
rm -f reports/e2e.xml reports/e2e-s17-a.xml
awake npm run --silent e2e -- --grep "@S17" >/tmp/s17-e2e.log 2>&1 || { tail -40 /tmp/s17-e2e.log; fail "npm run e2e (S17)"; }
[ -f reports/e2e.xml ] && cp reports/e2e.xml reports/e2e-s17-a.xml
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep "\[UX1\].*@S1[456]|\[SECRECY:.*@S1[456]" >/tmp/s17-e2e2.log 2>&1 || { tail -40 /tmp/s17-e2e2.log; fail "npm run e2e (UX1 and secrecy of S14-S16)"; }
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
import { planTitles } from "./reports/s17-titles.mjs";
const cases = [];
for (const file of ["reports/e2e-s17-a.xml", "reports/e2e.xml"]) {
  if (!existsSync(file)) { console.log(`${file} missing`); continue; }
  const xml = readFileSync(file, "utf8");
  for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
    const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
    for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
      const name = attrs.match(/\bname="([^"]*)"/)?.[1] ?? "";
      cases.push({ file, project, name: name.replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&quot;/g, "\"").replace(/&apos;/g, "\u0027"), passed: !/<(failure|error|skipped)\b/.test(inner) });
    }
  }
}
const all = planTitles();
const titles = [];
for (let n = 23; n <= 32; n++) { if (!all[n]) console.log(`plan title ${n} not found`); else titles.push(...all[n]); }
if (titles.length !== 14) console.log(`expected 14 e2e titles (23-32, 23 and 24 three times), found ${titles.length}`);
for (const title of titles) {
  const hits = cases.filter((c) => c.name.includes(title) && c.name.includes("@S17"));
  const bad = hits.filter((c) => !c.passed);
  const projects = new Set(hits.filter((c) => c.passed).map((c) => c.project));
  if (bad.length) console.log(`e2e not passed: ${title.slice(0, 100)} (${bad.map((c) => c.project).join(", ")})`);
  else if (!(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not run and passed in both browsers: ${title.slice(0, 100)}`);
}
const earlier = cases.filter((c) => c.file === "reports/e2e.xml");
if (!earlier.some((c) => /\[UX1\]/.test(c.name))) console.log("no earlier UX1 case ran");
if (!earlier.some((c) => /\[SECRECY:/.test(c.name))) console.log("no earlier secrecy case ran");
for (const c of cases) if (!c.passed) console.log(`e2e not passed: ${c.name.slice(0, 100)} (${c.project})`);
')"
report "$out" "e2e titles 23-32 passed in Chromium and WebKit; every earlier UX1 and secrecy case of S14-S16 that ran passed"

# 2. reports/vitest.xml holds titles 1-22, all passed.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
import { planTitles } from "./reports/s17-titles.mjs";
if (!existsSync("reports/vitest.xml")) { console.log("reports/vitest.xml missing (run npm test)"); process.exit(0); }
const xml = readFileSync("reports/vitest.xml", "utf8");
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const cases = [];
for (const [, attrs, body = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
  cases.push({ name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(body) });
}
const all = planTitles();
for (let n = 1; n <= 22; n++) {
  const t = all[n]?.[0];
  if (!t) { console.log(`plan title ${n} not found`); continue; }
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t.slice(0, 100)}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t.slice(0, 100)}`);
}
// Fix round 1 (verifier risk 4): the history file goes when the game file fails; unreadable history files are skipped.
for (const t of [
  "[A6] when the game file cannot be written after the history file, endGame is refused saveFailed, the history file is removed and the game is not ended",
  "[A6] unreadable history files are skipped and left as they are; God\x27s history lists the readable ones",
]) {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t.slice(0, 100)}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t.slice(0, 100)}`);
}
')"
report "$out" "vitest titles 1-22 and the two fix-round history tests passed"

# 3. Strings used exist; data-latin values; the base fa.json keys unchanged; the new keys are exactly the plan's table.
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
  for (const m of text.matchAll(/["\x27`]((?:recap|god\.history|god\.month)\.[\w.]+)["\x27`]/g)) if (!/\.$/.test(m[1]) && !has(m[1])) console.log(`${f}: "${m[1]}" is not in fa.json`);
  for (const m of text.matchAll(/data-latin=["{]*["\x27]?([\w-]+)/g)) if (!["name", "address"].includes(m[1])) console.log(`${f}: data-latin="${m[1]}" is neither name nor address`);
}
const flat = (node, key, into) => { if (typeof node === "string") into[key] = node; else for (const [k, v] of Object.entries(node)) flat(v, key ? `${key}.${k}` : k, into); return into; };
const old = flat(JSON.parse(execFileSync("git", ["show", `${process.env.BASE}:src/client/fa.json`], { encoding: "utf8" })), "", {});
const now = flat(fa, "", {});
const plan = readFileSync("plans/S17/plan.md", "utf8");
const table = plan.slice(plan.indexOf("## New Persian strings"));
const approved = {};
for (const m of table.matchAll(/^\| `([\w.]+)`(?:\u2013`(\d+)`)? \| ([^|]+?) \|/gm)) {
  if (m[1] === "Key") continue;
  if (m[2]) {
    const months = m[3].split("\u060c").map((x) => x.trim());
    if (months.length !== 12) console.log(`the month row has ${months.length} names`);
    months.forEach((name, i) => { approved[m[1].replace(/\.1$/, `.${i + 1}`)] = name; });
  } else approved[m[1]] = m[1] === "recap.sep" ? "\u060c " : m[3];
}
const rows = (table.match(/^\| `[\w.]+`/gm) ?? []).length;
if (rows !== 55) console.log(`expected 55 table rows in the plan, found ${rows}`);
if (Object.keys(approved).length !== 66) console.log(`expected 66 approved keys (54 rows and 12 months), found ${Object.keys(approved).length}`);
for (const [k, v] of Object.entries(old)) if (now[k] !== v) console.log(`fa.json ${k} changed or was removed since the base commit`);
for (const k of Object.keys(now)) if (!(k in old) && !(k in approved)) console.log(`fa.json has a new key ${k} that is not in the table`);
for (const [k, v] of Object.entries(approved)) if (now[k] !== v) console.log(`fa.json ${k} is not the table text`);
')"
report "$out" "strings used exist; data-latin is name or address; base keys unchanged; new keys are exactly the table, text for text"

# 4. Frozen since the base commit.
frozen=(src/protocol src/client/shared content assets tests/helpers tests/review)
while IFS= read -r f; do
  case "$f" in src/engine/recap.ts|src/server/store/*|src/server/game/room.ts|tests/fixtures/games/*) ;; *) frozen+=("$f") ;; esac
done < <(git ls-files src/engine src/server tests/fixtures; git ls-files -o --exclude-standard src/engine src/server tests/fixtures)
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
report "$out" "engine (but recap.ts), protocol, server (but store and room.ts), shared client, content, assets, helpers, other fixtures and review untouched"

# 5. Every e2e title at the base commit is still there, and no earlier e2e file changed.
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
const changed = execFileSync("git", ["diff", "--name-only", process.env.BASE, "--", "tests/e2e"], { encoding: "utf8" }).split("\n").filter(Boolean);
for (const f of changed) console.log(`earlier e2e file changed: ${f}`);
')"
report "$out" "every earlier e2e title is still there and no earlier e2e file changed"

# 6. The shots exist for B, -a and -c, and the six base images.
out="$(for t in "" -a -c; do
  for s in player-phone-end-recap public-tv-recap public-tv-recap-last public-tv-recap-long god-phone-end-recap god-phone-history god-phone-add-history; do
    [ -s "plans/S17/shots/$s$t.png" ] || echo "plans/S17/shots/$s$t.png missing"
  done
done
for b in god-phone god-tv player-phone player-tv public-phone public-tv; do [ -s "plans/S17/shots/$b.png" ] || echo "plans/S17/shots/$b.png missing"; done
# Fix round 3: the theme-C God night console and its show-one-role sheet.
for n in god-phone-night-c god-phone-night-show-c; do [ -s "plans/S17/shots/$n.png" ] || echo "plans/S17/shots/$n.png missing"; done)"
report "$out" "the S17 shots (with the add-player sheet counts) and the six base images exist"

# 7. layout-recap.json: every page inside 1280x720, no text under 20 px, at most 6 lines per column; the end scenes fit
# with the hint, which covers nothing.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S17/shots/layout-recap.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const entries = JSON.parse(readFileSync(file, "utf8"));
const want = [];
for (const t of ["", "-a", "-c"]) for (const s of ["recap", "recap-last", "recap-long", "end"]) want.push(`public-tv-${s}${t}`);
for (const n of want) if (!entries.some((e) => e.name === n)) console.log(`no layout for ${n}`);
for (const e of entries) {
  if (e.viewport.width !== 1280 || e.viewport.height !== 720) console.log(`${e.name} was not shot at 1280x720`);
  if (e.bottom > 720) console.log(`${e.name}: bottom ${e.bottom}`);
  if (e.scrollHeight > 720) console.log(`${e.name}: scrollHeight ${e.scrollHeight}`);
  for (const s of e.small) console.log(`${e.name}: text under 20 px: ${s}`);
  const recap = /public-tv-recap/.test(e.name);
  if (recap && (!e.lines.length || e.lines.some((x) => x < 1 || x > 6))) console.log(`${e.name}: lines per column ${e.lines.join(",")}`);
  // Fix round 2 (verifier risk A): no row past its column frame, no column over the footer.
  if (recap) {
    if (!Array.isArray(e.cols) || e.cols.length !== e.lines.length) console.log(`${e.name}: no per-column measure`);
    for (const c of e.cols ?? []) {
      if (c.itemsBottom > c.bottom + 0.5) console.log(`${e.name}: ${c.round} rows end at ${c.itemsBottom}, its frame at ${c.bottom}`);
      if (e.footTop === null || c.bottom > e.footTop + 0.5) console.log(`${e.name}: ${c.round} ends at ${c.bottom}, the footer starts at ${e.footTop}`);
    }
    // Fix round 3 (UI review round 3, finding 1): the winners line on the last page, measured with its tilt, clears the
    // lowest column by 8 px and ends above the footer.
    if (/public-tv-recap-last/.test(e.name) && !e.winner) console.log(`${e.name}: no winners line measured`);
    if (e.winner) {
      const low = Math.max(...(e.cols ?? []).map((c) => c.bottom));
      if (e.winner.top < low + 8) console.log(`${e.name}: the winners line starts at ${e.winner.top}, the lowest column ends at ${low}`);
      if (e.footTop === null || e.winner.bottom > e.footTop) console.log(`${e.name}: the winners line ends at ${e.winner.bottom}, the footer starts at ${e.footTop}`);
    }
  }
  if (/public-tv-end/.test(e.name)) {
    if (!e.hint) console.log(`${e.name}: no recap hint`);
    else {
      if (e.hint.top < 0 || e.hint.bottom > 720) console.log(`${e.name}: the hint spans ${e.hint.top} to ${e.hint.bottom}`);
      for (const c of e.hint.covers) console.log(`${e.name}: the hint covers ${c}`);
    }
  }
}
')"
report "$out" "the laptop recap pages and end scenes stay inside 1280x720, text 20 px or more, at most 6 lines a column, the hint clear"

# 7b. Fix round 2 (verifier risk A): every page of both recap games in every theme (layout-recap-pages.json): inside
# 1280x720, text 20 px or more, 1 to 6 lines a column, no row past its column frame, no column over the footer.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S17/shots/layout-recap-pages.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const entries = JSON.parse(readFileSync(file, "utf8"));
for (const theme of ["a", "b", "c"]) for (const game of ["endRecap", "endLong"]) {
  const runs = entries.filter((e) => e.theme === theme && e.game === game);
  const pages = runs[0]?.pages ?? 0;
  if (!runs.length || runs.length !== pages) console.log(`${game} in theme ${theme}: ${runs.length} pages measured of ${pages}`);
  if (game === "endRecap" && pages < 4) console.log(`${game} in theme ${theme}: only ${pages} pages`);
  if (game === "endLong" && pages < 8) console.log(`${game} in theme ${theme}: only ${pages} pages`);
}
for (const e of entries) {
  if (e.viewport.width !== 1280 || e.viewport.height !== 720) console.log(`${e.name} was not measured at 1280x720`);
  if (e.bottom > 720) console.log(`${e.name}: bottom ${e.bottom}`);
  if (e.scrollHeight > 720) console.log(`${e.name}: scrollHeight ${e.scrollHeight}`);
  for (const s of e.small) console.log(`${e.name}: text under 20 px: ${s}`);
  if (!e.lines.length || e.lines.some((x) => x < 1 || x > 6)) console.log(`${e.name}: lines per column ${e.lines.join(",")}`);
  if (e.cols.length !== e.lines.length) console.log(`${e.name}: no per-column measure`);
  for (const c of e.cols) {
    if (c.itemsBottom > c.bottom + 0.5) console.log(`${e.name}: ${c.round} rows end at ${c.itemsBottom}, its frame at ${c.bottom}`);
    if (e.footTop === null || c.bottom > e.footTop + 0.5) console.log(`${e.name}: ${c.round} ends at ${c.bottom}, the footer starts at ${e.footTop}`);
  }
  // Fix round 3 (UI review round 3, finding 1): the winners line only on the last page; there, measured with its tilt,
  // it clears the lowest column by 8 px and ends above the footer.
  if (e.page === e.pages && !e.winner) console.log(`${e.name}: no winners line on the last page`);
  if (e.page !== e.pages && e.winner) console.log(`${e.name}: a winners line before the last page`);
  if (e.winner) {
    const low = Math.max(...e.cols.map((c) => c.bottom));
    if (e.winner.top < low + 8) console.log(`${e.name}: the winners line starts at ${e.winner.top}, the lowest column ends at ${low}`);
    if (e.footTop === null || e.winner.bottom > e.footTop) console.log(`${e.name}: the winners line ends at ${e.winner.bottom}, the footer starts at ${e.footTop}`);
  }
}
')"
report "$out" "every recap page of both games in every theme fits, with no row past its column and no column over the footer"

# 7c. Fix round 2: every visible text in the theme-C S17 shots is at least 4.5:1 (contrast-c.json).
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S17/shots/contrast-c.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const entries = JSON.parse(readFileSync(file, "utf8"));
// Fix round 3 (verifier round 3): the God console at night in theme C, and its show-one-role sheet, are measured too.
for (const s of ["player-phone-end-recap-c", "public-tv-recap-c", "public-tv-recap-last-c", "public-tv-recap-long-c", "god-phone-end-recap-c", "god-phone-history-c", "god-phone-add-history-c", "public-tv-end-c", "god-phone-night-c", "god-phone-night-show-c"]) {
  const e = entries.find((x) => x.name === s);
  if (!e) { console.log(`no contrast measure for ${s}`); continue; }
  if (e.checked < 10) console.log(`${s}: only ${e.checked} texts measured`);
  for (const l of e.low) console.log(`${s}: ${l.ratio}:1 for ${l.color} on ${l.background}`);
}
')"
report "$out" "every visible text in the theme-C S17 shots is at least 4.5:1"

# 8. visible-text.json: the recap shots show night, day and role names; God's history its title and the month; no
# pre-end shot shows a role name.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S17/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const roles = JSON.parse(readFileSync("content/roles.json", "utf8"));
const names = Object.values(roles).map((r) => r.name_fa);
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const word = (s) => s.split("{")[0].trim();
const night = word(fa.phase.night);
const day = word(fa.phase.day);
const entries = JSON.parse(readFileSync(file, "utf8"));
const find = (view, size, state) => entries.find((x) => x.view === view && x.size === size && x.state === state);
// Fix round 2 (verifier risk C): every finished-games count the seeded history gives a profile.
const perProfile = {};
for (const h of ["h1", "h2", "h3"]) for (const p of JSON.parse(readFileSync(`tests/fixtures/games/history/${h}.json`, "utf8")).players) perProfile[p.profileId] = (perProfile[p.profileId] ?? 0) + 1;
const countsWanted = [...new Set(Object.values(perProfile))].sort();
if (countsWanted.length < 2) console.log(`the history fixtures give only the counts ${countsWanted.join(",")}`);
for (const t of ["", "-a", "-c"]) {
  const shots = [["player", "phone", `end-recap${t}`], ["public", "tv", `recap${t}`], ["public", "tv", `recap-last${t}`], ["public", "tv", `recap-long${t}`]];
  for (const [view, size, state] of shots) {
    const e = find(view, size, state);
    if (!e) { console.log(`no rendered text for ${view}-${size}-${state}`); continue; }
    const all = e.texts.join("\n");
    if (!all.includes(night)) console.log(`${view}-${size}-${state} does not show ${night}`);
    if (!names.some((n) => all.includes(n))) console.log(`${view}-${size}-${state} shows no role name`);
    // The last page holds only the last night and the winners; every other recap shot also shows a day.
    if (!state.startsWith("recap-last") && !all.includes(day)) console.log(`${view}-${size}-${state} does not show ${day}`);
    if (state.startsWith("recap-last") && !all.includes(fa.end.citizens)) console.log(`${view}-${size}-${state} does not show the winners`);
  }
  const h = find("god", "phone", `history${t}`);
  if (!h) console.log(`no rendered text for god-phone-history${t}`);
  else {
    const all = h.texts.join("\n");
    if (!all.includes(fa.god.history.title)) console.log(`god-phone-history${t} does not show ${fa.god.history.title}`);
    if (!all.includes(fa.god.month["10"])) console.log(`god-phone-history${t} does not show ${fa.god.month["10"]}`);
  }
  // Fix round 1: the add-player sheet shows the finished games of each seeded profile.
  const a = find("god", "phone", `add-history${t}`);
  if (!a) console.log(`no rendered text for god-phone-add-history${t}`);
  else for (const n of countsWanted) {
    const want = fa.god.history.games.replace("{n}", String(n).replace(/[0-9]/g, (d) => "\u06f0\u06f1\u06f2\u06f3\u06f4\u06f5\u06f6\u06f7\u06f8\u06f9"[Number(d)]));
    if (!a.texts.includes(want)) console.log(`god-phone-add-history${t} does not show the count ${n} as its exact text`);
  }
}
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
')"
report "$out" "the recap shots show night, day and role names; God's history shows its title and the month; no pre-end shot shows a role name"

# 9. No Intl, locale strings, physical CSS or browser dialogs in the client; the recap is set only after the end.
out="$(
grep -rnE 'Intl\.|toLocaleString' src/client 2>/dev/null | sed 's/^/locale API: /'
grep -rnE '(margin|padding|border)-(left|right)|(^|[[:space:];{])(left|right)[[:space:]]*:|text-align:[[:space:]]*(left|right)|float:[[:space:]]*(left|right)' --include='*.css' src/client 2>/dev/null | sed 's/^/physical CSS: /'
grep -rnE 'marginLeft|marginRight|paddingLeft|paddingRight' --include='*.tsx' src/client 2>/dev/null | sed 's/^/physical style: /'
grep -rnE '(^|[^A-Za-z0-9_])(confirm|alert)\(' --include='*.ts' --include='*.tsx' src/client 2>/dev/null | sed 's/^/browser dialog: /'
node --input-type=module -e '
import { readFileSync } from "node:fs";
for (const f of ["src/views/player.ts", "src/views/public.ts"]) {
  const s = readFileSync(f, "utf8");
  const start = s.indexOf("if (game.ended) {");
  let end = -1;
  if (start >= 0) { let depth = 0; for (let i = s.indexOf("{", start); i < s.length; i++) { if (s[i] === "{") depth++; else if (s[i] === "}" && --depth === 0) { end = i; break; } } }
  const sets = [...s.matchAll(/\.recap\s*=/g)].map((m) => m.index);
  if (!sets.length) console.log(`${f}: recap is never set`);
  for (const i of sets) if (start < 0 || i < start || i > end) console.log(`${f}: recap is set outside the ended branch`);
}
'
)"
report "$out" "no Intl, locale strings, physical CSS or dialogs in the client; recap set only inside the ended branch"

[ "$fails" -eq 0 ] || { echo "FAIL: S17 checks ($fails)"; exit 1; }
echo "ok: S17 checks"
