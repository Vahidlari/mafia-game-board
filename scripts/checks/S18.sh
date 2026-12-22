#!/usr/bin/env bash
# S18 checks: build and e2e in Chromium and WebKit (titles 1-8 passed; the earlier reduced-motion, thump, UX1, R23, R16 and
# held-card cases pass), frozen folders untouched, earlier e2e titles and files kept, the CSS motion rules, the shots,
# the reduced-motion layout and contrast, the visible text, and the source rules.
# The planned titles are read from plans/S18/plan.md, so this file holds no Persian text.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S18: $1"; }
ok() { echo "ok: S18: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"

# The planned test titles, numbered as in the plan ("N. `title`"); 1 to 6 expand {a|b|c} to the three themes.
titles_js='
import { readFileSync } from "node:fs";
export function planTitles() {
  const whole = readFileSync("plans/S18/plan.md", "utf8");
  const from = whole.indexOf("## Tests first");
  const plan = whole.slice(from, whole.indexOf("\n## ", from + 5));
  const out = {};
  for (const m of plan.matchAll(/^(\d+)\. `(.+?)`(?: \(\u00d73\))?$/gm)) {
    const n = Number(m[1]);
    if (n < 1 || n > 8) continue;
    out[n] = m[2].includes("{a|b|c}") ? ["a", "b", "c"].map((t) => m[2].replace("{a|b|c}", t)) : [m[2]];
  }
  return out;
}
'
mkdir -p reports
printf '%s\n' "$titles_js" >reports/s18-titles.mjs

# 1. Build; e2e @S18, then the earlier cases whose behaviour S18 touches, in both browsers.
npm run --silent build >/tmp/s18-build.log 2>&1 || { tail -20 /tmp/s18-build.log; fail "npm run build"; }
rm -f reports/e2e.xml reports/e2e-s18-a.xml
awake npm run --silent e2e -- --grep "@S18" >/tmp/s18-e2e.log 2>&1 || { tail -40 /tmp/s18-e2e.log; fail "npm run e2e (S18)"; }
[ -f reports/e2e.xml ] && cp reports/e2e.xml reports/e2e-s18-a.xml
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep "with reduced motion.*@S1[56]|thumps.*@S16|\[UX1\].*@S1[456]|\[R23\].*@S1[456]|\[R16\].*@S1[456]|\[UX4\].*held.*@S10" >/tmp/s18-e2e2.log 2>&1 || { tail -40 /tmp/s18-e2e2.log; fail "npm run e2e (earlier motion, end, lottery, card and held-card cases)"; }
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
import { planTitles } from "./reports/s18-titles.mjs";
const cases = [];
for (const file of ["reports/e2e-s18-a.xml", "reports/e2e.xml"]) {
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
for (let n = 1; n <= 8; n++) { if (!all[n]) console.log(`plan title ${n} not found`); else titles.push(...all[n]); }
if (titles.length !== 20) console.log(`expected 20 e2e titles (1-6 three times, 7 and 8 once), found ${titles.length}`);
for (const title of titles) {
  const hits = cases.filter((c) => c.name.includes(title) && c.name.includes("@S18"));
  const bad = hits.filter((c) => !c.passed);
  const projects = new Set(hits.filter((c) => c.passed).map((c) => c.project));
  if (bad.length) console.log(`e2e not passed: ${title.slice(0, 100)} (${bad.map((c) => c.project).join(", ")})`);
  else if (!(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not run and passed in both browsers: ${title.slice(0, 100)}`);
}
const earlier = cases.filter((c) => c.file === "reports/e2e.xml");
for (const [re, label] of [[/with reduced motion/, "reduced-motion"], [/thumps/, "thump"], [/\[UX1\]/, "UX1"], [/\[R23\]/, "R23"], [/\[R16\]/, "R16"]]) {
  if (!earlier.some((c) => re.test(c.name))) console.log(`no earlier ${label} case ran`);
}
for (const c of cases) if (!c.passed) console.log(`e2e not passed: ${c.name.slice(0, 100)} (${c.project})`);
')"
report "$out" "e2e titles 1-8 passed in Chromium and WebKit; every earlier reduced-motion, thump, UX1, R23, R16 and held-card case that ran passed"

# 2. Frozen since the base commit; every earlier e2e title still there; no earlier e2e file changed.
frozen=(src/client/fa.json src/client/god src/client/themes/recap src/client/shared/net src/engine src/views src/protocol src/server content assets tests/fixtures tests/helpers tests/review scripts)
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | grep -vx 'scripts/checks/S18.sh' | sed 's/^/changed: /' )"
report "$out" "fa.json, God's console, the recap, net, engine, views, protocol, server, content, assets, fixtures, helpers, review and scripts untouched"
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

# 3. The CSS motion rules: nothing loops, every animation is at most 4 s and at least 100 ms, no new transition but
# `transition: none`, logical properties only, new keyframes carry the prefix of their theme; and no Persian outside fa.json.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
const walk = (d) => readdirSync(d).flatMap((n) => { const f = path.join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
const css = walk("src/client").filter((f) => f.endsWith(".css"));
const secs = (v) => (v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000);
const TIME = /^-?[\d.]+m?s$/;
for (const f of css) {
  const text = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  if (/\binfinite\b/.test(text)) console.log(`${f}: infinite`);
  // Rule by rule: a rule with the shorthand, or with longhands that carry over the last shorthand of the file.
  let last = { dur: 0, delay: 0, count: 1 };
  for (const [, , body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const m = body.match(/(?:^|[;\s])animation:\s*([^;]+)/);
    let cur = null;
    if (m) {
      const toks = m[1].trim().split(/\s+/);
      const times = toks.filter((t) => TIME.test(t));
      const count = toks.find((t) => /^\d+$/.test(t));
      if (times.length) cur = { dur: secs(times[0]), delay: times[1] ? secs(times[1]) : 0, count: count ? Number(count) : 1 };
    } else if (/animation-(duration|delay|iteration-count)/.test(body)) cur = { ...last };
    if (!cur) continue;
    const d = body.match(/animation-duration:\s*([\d.]+m?s)/); if (d) cur.dur = secs(d[1]);
    const de = body.match(/animation-delay:\s*([\d.]+m?s)/); if (de) cur.delay = secs(de[1]);
    const c = body.match(/animation-iteration-count:\s*(\d+)/); if (c) cur.count = Number(c[1]);
    last = { ...cur };
    if (cur.delay + cur.dur * cur.count > 4000) console.log(`${f}: an animation runs ${cur.delay + cur.dur * cur.count} ms: ${body.trim().slice(0, 70)}`);
    if (cur.dur < 100) console.log(`${f}: an animation under 100 ms: ${body.trim().slice(0, 70)}`);
  }
}
const diff = execFileSync("git", ["diff", "-U0", process.env.BASE, "--", "src/client"], { encoding: "utf8" });
let file = "";
for (const line of diff.split("\n")) {
  const h = line.match(/^\+\+\+ b\/(.+)$/); if (h) { file = h[1]; continue; }
  if (!line.startsWith("+") || !file.endsWith(".css")) continue;
  const t = line.slice(1);
  if (/(^|[\s;{])transition\s*:/.test(t) && !/transition:\s*none/.test(t)) console.log(`${file}: a transition was added: ${t.trim()}`);
  const k = t.match(/@keyframes\s+([\w-]+)/);
  if (k) {
    const prefix = /themes\/a\//.test(file) ? "a-" : /themes\/b\//.test(file) ? "b-" : /themes\/c\//.test(file) ? "c-" : "";
    if (prefix && !k[1].startsWith(prefix)) console.log(`${file}: keyframes ${k[1]} lacks its theme prefix ${prefix}`);
  }
  if (/(^|[\s;{])(margin|padding|border)-(left|right)|(^|[\s;{])(left|right)\s*:|text-align:\s*(left|right)|float:\s*(left|right)/.test(t)) console.log(`${file}: a physical CSS property was added: ${t.trim()}`);
  if (/[\u0600-\u06ff]/.test(t)) console.log(`${file}: Persian text added to CSS`);
}
// No Persian outside fa.json in added source lines (comments included).
file = "";
for (const line of diff.split("\n")) {
  const h = line.match(/^\+\+\+ b\/(.+)$/); if (h) { file = h[1]; continue; }
  if (line.startsWith("+") && !file.endsWith("fa.json") && /[\u0600-\u06ff]/.test(line)) console.log(`${file}: Persian text added outside fa.json`);
}
for (const f of walk("src/client").filter((x) => /shared\/(motion|ui\/CardBack)/.test(x))) if (/[\u0600-\u06ff]/.test(readFileSync(f, "utf8"))) console.log(`${f}: Persian text`);
')"
report "$out" "no infinite loop, each animation 100 ms to 4 s, no added transition but none, logical properties only, prefixed keyframes, no Persian outside fa.json"

# 4. The shots exist for B, -a and -c, and the six base images.
out="$(for t in "" -a -c; do
  for s in night dawn morning-dead day-outcome day-eliminated lottery-flipped card end; do
    [ -s "plans/S18/shots/public-tv-$s-rm$t.png" ] || echo "plans/S18/shots/public-tv-$s-rm$t.png missing"
  done
  for s in card card-shown; do
    [ -s "plans/S18/shots/player-phone-$s-rm$t.png" ] || echo "plans/S18/shots/player-phone-$s-rm$t.png missing"
  done
done
for b in god-phone god-tv player-phone player-tv public-phone public-tv; do [ -s "plans/S18/shots/$b.png" ] || echo "plans/S18/shots/$b.png missing"; done)"
report "$out" "the 30 reduced-motion shots and the six base images exist"

# 5. motion-s18.json: every reduced-motion entry is measured; the laptop ones are inside 1280x720 with no text under 20 px; no
# low contrast anywhere. contrast-a/b/c.json: an entry for every shot; theme-C, reduced-motion and elimination shots have
# no low contrast; a theme A or B shot with low contrast must be listed in the notes and may not get worse than recorded.
out="$(node --input-type=module -e '
import { existsSync, readFileSync, readdirSync } from "node:fs";
const motion = "plans/S18/shots/motion-s18.json";
const contrast = "plans/S18/shots/contrast-c.json";
if (!existsSync(motion)) console.log(`${motion} missing`);
else {
  const entries = JSON.parse(readFileSync(motion, "utf8"));
  const want = [];
  for (const t of ["", "-a", "-c"]) {
    for (const s of ["night", "dawn", "morning-dead", "day-outcome", "day-eliminated", "lottery-flipped", "card", "end"]) want.push(`public-tv-${s}-rm${t}`);
    for (const s of ["card", "card-shown"]) want.push(`player-phone-${s}-rm${t}`);
  }
  for (const n of want) if (!entries.some((e) => e.name === n)) console.log(`no motion measure for ${n}`);
  for (const e of entries) {
    const laptop = e.name.startsWith("public-tv-");
    if (laptop) {
      if (e.viewport.width !== 1280 || e.viewport.height !== 720) console.log(`${e.name} was not shot at 1280x720`);
      if (e.bottom > 720) console.log(`${e.name}: bottom ${e.bottom}`);
      if (e.scrollHeight > 720) console.log(`${e.name}: scrollHeight ${e.scrollHeight}`);
      for (const s of e.small) console.log(`${e.name}: text under 20 px: ${s}`);
    }
    for (const l of e.low) console.log(`${e.name}: ${l.ratio}:1 for ${l.color} on ${l.background} (${l.text})`);
  }
}
for (const f of ["contrast-a.json", "contrast-b.json"]) if (!existsSync(`plans/S18/shots/${f}`)) console.log(`plans/S18/shots/${f} missing`);
for (const t of ["", "-a", "-c"]) if (!existsSync(`plans/S18/shots/public-tv-day-eliminated${t}.png`)) console.log(`public-tv-day-eliminated${t}.png missing`);
// Shots named under "Open for /tweak" in build-notes.md (that section only, up to the next heading) are older surfaces
// S18 does not touch. Only theme A and B shots may be listed: every theme-C shot, every reduced-motion shot and every
// elimination shot must be clean. A listed shot may not get worse than the numbers recorded in the notes: its lowest
// ratio, its count of low texts, and the same two for its first screen alone.
const notes = readFileSync("plans/S18/build-notes.md", "utf8");
const from = notes.indexOf("## Open for /tweak");
const section = from < 0 ? "" : notes.slice(from + 5, notes.indexOf("\n## ", from + 5) < 0 ? undefined : notes.indexOf("\n## ", from + 5) + 0);
const open = new Map();
for (const m of section.matchAll(/^- `([\w-]+)`: lowest ([\d.]+):1, (\d+) texts, first screen (?:([\d.]+):1|none), (\d+) texts \(/gm)) {
  open.set(m[1], { lowest: Number(m[2]), count: Number(m[3]), firstLowest: m[4] ? Number(m[4]) : null, firstCount: Number(m[5]) });
}
const shots = readdirSync("plans/S18/shots").filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4));
const measured = new Map();
for (const f of ["contrast-c.json", "contrast-a.json", "contrast-b.json"]) {
  if (!existsSync(`plans/S18/shots/${f}`)) { console.log(`plans/S18/shots/${f} missing`); continue; }
  for (const e of JSON.parse(readFileSync(`plans/S18/shots/${f}`, "utf8"))) measured.set(e.name, e);
}
const themeC = shots.filter((n) => n.endsWith("-c"));
if (themeC.length < 50) console.log(`only ${themeC.length} theme-C shots found`);
const strict = (n) => n.endsWith("-c") || /-rm(-[ac])?$/.test(n) || /day-eliminated/.test(n);
for (const n of open.keys()) if (strict(n)) console.log(`${n} is listed under Open for /tweak, but theme-C, reduced-motion and elimination shots may not be listed`);
for (const n of shots) {
  const e = measured.get(n);
  if (!e) { console.log(`no contrast measure for ${n}`); continue; }
  const lowest = e.low.length ? Math.min(...e.low.map((l) => l.ratio)) : null;
  if (strict(n)) {
    for (const l of e.low) console.log(`${n}: ${l.ratio}:1 for ${l.color} on ${l.background} (${l.text})`);
    continue;
  }
  if (!e.low.length) continue;
  const was = open.get(n);
  if (!was) { console.log(`${n}: low contrast (${lowest}:1) and the shot is not listed under Open for /tweak`); continue; }
  if (lowest < was.lowest) console.log(`${n}: lowest ratio ${lowest}:1 is worse than the ${was.lowest}:1 in the notes`);
  if (e.low.length > was.count) console.log(`${n}: ${e.low.length} low texts, the notes record ${was.count}`);
  if (!e.first) console.log(`${n}: no first-screen measure`);
  else {
    if (e.first.count > was.firstCount) console.log(`${n}: ${e.first.count} low texts on the first screen, the notes record ${was.firstCount}`);
    if (e.first.lowest !== null && (was.firstLowest === null || e.first.lowest < was.firstLowest)) console.log(`${n}: first screen lowest ${e.first.lowest}:1 is worse than the notes record`);
  }
}
for (const n of open.keys()) if (!shots.includes(n)) console.log(`${n} is listed under Open for /tweak but there is no such shot`);
')"
report "$out" "the reduced-motion laptop shots stay inside 1280x720 with text 20 px or more; no low contrast in them, in the elimination shots, or in any shot not listed under Open for /tweak"

# 6. visible-text.json: each reduced-motion shot shows the same texts as its full-motion twin; no pre-end shot shows a role name.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S18/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const roles = JSON.parse(readFileSync("content/roles.json", "utf8"));
const names = Object.values(roles).map((r) => r.name_fa);
const entries = JSON.parse(readFileSync(file, "utf8"));
const find = (view, size, state) => entries.find((x) => x.view === view && x.size === size && x.state === state);
let pairs = 0;
for (const t of ["", "-a", "-c"]) {
  const list = [];
  for (const s of ["night", "dawn", "morning-dead", "day-outcome", "day-eliminated", "lottery-flipped", "card", "end"]) list.push(["public", "tv", s]);
  for (const s of ["card", "card-shown"]) list.push(["player", "phone", s]);
  for (const [view, size, s] of list) {
    const rm = find(view, size, `${s}-rm${t}`);
    const twin = find(view, size, `${s}${t}`);
    if (!rm || !twin) { console.log(`no rendered text for ${view}-${size}-${s}-rm${t} or its twin`); continue; }
    pairs++;
    const [a, b] = [new Set(rm.texts), new Set(twin.texts)];
    for (const x of a) if (!b.has(x)) console.log(`${view}-${size}-${s}-rm${t} shows a text its twin does not: ${x.slice(0, 40)}`);
    for (const x of b) if (!a.has(x)) console.log(`${view}-${size}-${s}-rm${t} lacks a text its twin shows: ${x.slice(0, 40)}`);
    // Before the end only the holder sees a role name, and only on the held card; the end names every role.
    const quiet = s !== "end" && s !== "card-shown";
    if (quiet) for (const n of names) if (rm.texts.some((x) => x.includes(n))) console.log(`${view}-${size}-${s}-rm${t} shows a role name: ${n}`);
  }
}
if (pairs !== 30) console.log(`expected 30 shot and twin pairs, compared ${pairs}`);
')"
report "$out" "each reduced-motion shot shows the texts of its full-motion twin; no pre-end shot shows a role name"

# 7. Source rules: no locale API, dialog, script animation or interval in the themes; both shells settle.
out="$(
grep -rnE 'Intl\.|toLocaleString|(^|[^A-Za-z0-9_])(confirm|alert)\(|\.animate\(|setInterval\(' --include='*.ts' --include='*.tsx' src/client/themes 2>/dev/null | sed 's/^/theme file: /'
for f in src/client/player/PlayerApp.tsx src/client/public/PublicApp.tsx; do grep -q 'useSettle(' "$f" || echo "$f does not call useSettle"; done
[ -f src/client/shared/motion.ts ] || echo "src/client/shared/motion.ts missing"
)"
report "$out" "no Intl, toLocaleString, dialog, .animate() or setInterval() in the theme files; both shells call useSettle"

[ "$fails" -eq 0 ] || { echo "FAIL: S18 checks ($fails)"; exit 1; }
echo "ok: S18 checks"
