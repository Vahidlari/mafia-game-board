#!/usr/bin/env bash
# S15 checks: build, e2e in Chromium and WebKit (every planned title passed), strings used exist and no key changed or
# added, frozen folders untouched, earlier e2e titles kept, imports of theme A, theme B's data hooks in theme A, theme A's
# CSS rules, the A shots, no role name where none belongs, logical CSS only, no browser dialogs, the public roster inside 1280x720.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S15: $1"; }
ok() { echo "ok: S15: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }


# 1. Build and e2e in both browsers.
npm run --silent build >/tmp/s15-build.log 2>&1 || { tail -20 /tmp/s15-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep @S15 >/tmp/s15-e2e.log 2>&1 || { tail -40 /tmp/s15-e2e.log; fail "npm run e2e"; }
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
if (!existsSync("reports/e2e.xml")) { console.log("reports/e2e.xml missing"); process.exit(0); }
const xml = readFileSync("reports/e2e.xml", "utf8");
const cases = [];
for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
  const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
  for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
    const name = attrs.match(/\bname="([^"]*)"/)?.[1] ?? "";
    cases.push({ project, name: name.replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&quot;/g, "\"").replace(/&apos;/g, "\u0027"), passed: !/<(failure|error|skipped)\b/.test(inner) });
  }
}
const titles = [
  "[UX10] God can pick «شب نوآر» when creating a game; phones and the laptop show theme A\u0027s lobby; «پرونده» stays greyed; after dealing the theme is fixed",
  "[UX10] every player and public screen of a theme-A game is drawn by theme A: lobby, role card, night, morning, day, vote, midday, lottery, card, out and end",
  "[A5] in theme A the remaining time on the speaker\u0027s phone, God\u0027s console and the laptop agree within 300 ms",
  "[UX4] in theme A the ring turns blood red at 10 s: amber at 11 s, red at 9 s",
  "[R24] in theme A an open accusation tally reaches the laptop only after God posts it; a closed vote never shows counts, only its outcome",
  "[R23] in theme A the laptop shows one face-down card per tied player, flips each called number, and exactly one is red",
  "[R16] in theme A only the drawer\u0027s phone shows the card before God publishes it; after publishing the laptop shows its name and text; other phones never show it",
  "[UX1] in theme A after «پایان بازی» the laptop\u0027s end scene finishes within 4 s and every page shows every role; each phone shows its own role and the winners",
  "[R32] in theme A a game with only Simple citizens and Simple mafia runs from lobby to the citizens\u0027 win",
  "[UX10] with reduced motion theme A only fades: no running animation changes transform",
  "[UX9] in theme A the timer, seats and counts show Persian digits and the timer digits use Lalezar",
  "[SECRECY:player] in theme A, from dealing to before the end no phone\u0027s DOM holds a role name other than its own and the public ones, nor a card it did not draw before publishing",
  "[SECRECY:public] in theme A, from dealing to before the end the laptop\u0027s DOM holds no role name except public ones, no closed-vote count and no unpublished card",
];
for (const title of titles) {
  const hits = cases.filter((c) => c.name.includes(title) && c.name.includes("@S15"));
  const bad = hits.filter((c) => !c.passed);
  const projects = new Set(hits.filter((c) => c.passed).map((c) => c.project));
  if (bad.length) console.log(`e2e not passed: ${title} (${bad.map((c) => c.project).join(", ")})`);
  else if (hits.length < 2) console.log(`e2e missing: ${title} (${hits.length} of 2)`);
  else if (!(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not run in both browsers: ${title}`);
}
')"
report "$out" "e2e titles passed in Chromium and WebKit"

# 2. Strings used exist; data-latin values.
out="$(node --input-type=module -e '
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
const walk = (d) => readdirSync(d).flatMap((n) => { const f = path.join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const has = (key) => key.split(".").reduce((o, p) => (o && typeof o === "object" ? o[p] : undefined), fa) !== undefined;
for (const f of walk("src/client").filter((x) => /\.(tsx?|html)$/.test(x))) {
  const text = readFileSync(f, "utf8");
  for (const m of text.matchAll(/\bt\(\s*["\x27]([\w.]+)["\x27]/g)) if (!has(m[1])) console.log(`${f}: t("${m[1]}") is not in fa.json`);
  for (const m of text.matchAll(/\bk="([\w.]+)"/g)) if (!has(m[1])) console.log(`${f}: k="${m[1]}" is not in fa.json`);
  for (const m of text.matchAll(/titleKey="([\w.]+)"/g)) if (!has(m[1])) console.log(`${f}: titleKey="${m[1]}" is not in fa.json`);
  for (const m of text.matchAll(/data-latin=["{]*["\x27]?([\w-]+)/g)) if (!["name", "address"].includes(m[1])) console.log(`${f}: data-latin="${m[1]}" is neither name nor address`);
}
')"
report "$out" "strings used exist in fa.json; data-latin is name or address"

# 3. No Persian key changed or added (decision 4: theme A reuses every key).
base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const old = JSON.parse(execFileSync("git", ["show", `${process.env.BASE}:src/client/fa.json`], { encoding: "utf8" }));
const flat = (node, key, into) => { if (typeof node === "string") into[key] = node; else for (const [k, v] of Object.entries(node)) flat(v, key ? `${key}.${k}` : k, into); return into; };
const a = flat(old, "", {});
const b = flat(fa, "", {});
for (const [k, v] of Object.entries(a)) if (b[k] !== v) console.log(`fa.json ${k} changed or was removed since the base commit`);
for (const k of Object.keys(b)) if (!(k in a)) console.log(`fa.json has a new key ${k}`);
')"
report "$out" "fa.json is unchanged since the base commit"

# 4. Frozen folders untouched since the base commit (the two shells and god/themes.ts are S15's).
frozen=(src/client/shared src/client/themes/b src/client/themes/c src/engine src/views src/protocol src/server content assets tests/fixtures)
while IFS= read -r f; do
  case "$f" in src/client/god/themes.ts|src/client/player/PlayerApp.tsx|src/client/public/PublicApp.tsx) ;; *) frozen+=("$f") ;; esac
done < <(git ls-files src/client/god src/client/player src/client/public; git ls-files -o --exclude-standard src/client/god src/client/player src/client/public)
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
report "$out" "shared, themes B and C, God (but themes.ts), the other player and public files, engine, views, protocol, server, content, assets and fixtures untouched"

# 5. Every e2e title at the base commit still exists, word for word.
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
')"
report "$out" "every earlier e2e title is still there"

# 6. Imports: theme A takes from theme B only the new-player form, the reference page and the midday rule; only the two
# shells import theme A.
out="$(
grep -rnE "from '[./]*/b/" src/client/themes/a 2>/dev/null | grep -vE "/b/player/NewPlayer\.tsx'|/b/player/Reference\.tsx'|/b/public/midday\.ts'" | sed 's/^/theme A imports from B: /'
grep -rnE "themes/b|\.\./b/" src/client/themes/a --include='*.css' 2>/dev/null | sed 's/^/theme A css imports B: /'
grep -rnE "themes/a/" src/client --include='*.ts' --include='*.tsx' 2>/dev/null | grep -vE "^src/client/themes/a/|^src/client/(player/PlayerApp|public/PublicApp)\.tsx:" | sed 's/^/imports theme A: /'
)"
report "$out" "theme A imports only the three allowed theme B parts; only the shells import theme A"

# 7. Theme B's data hooks are all in theme A; every A screen root says data-layout="a".
out="$(node --input-type=module -e '
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
const walk = (d) => readdirSync(d).flatMap((n) => { const f = path.join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
const b = [...walk("src/client/themes/b/player"), ...walk("src/client/themes/b/public"), "src/client/themes/b/Ring.tsx"].filter((f) => f.endsWith(".tsx") && !/NewPlayer\.tsx$|Reference\.tsx$/.test(f));
const a = walk("src/client/themes/a").filter((f) => f.endsWith(".tsx"));
const aText = a.map((f) => readFileSync(f, "utf8")).join("\n");
const names = new Set();
for (const f of b) for (const m of readFileSync(f, "utf8").matchAll(/\bdata-[a-z][a-z0-9-]*/g)) names.add(m[0]);
names.delete("data-latin");
for (const n of names) if (!aText.includes(n)) console.log(`theme A does not render ${n}`);
for (const f of a) { const t = readFileSync(f, "utf8"); if (t.includes("data-screen=") && !t.includes("data-layout=\"a\"")) console.log(`${f} sets data-screen without data-layout="a"`); }
if (names.size < 40) console.log(`only ${names.size} data hooks found in theme B`);
')"
report "$out" "theme A renders every data hook of theme B; its screens say data-layout=\"a\""

# 8. Theme A's CSS: every rule is in an a- context, every keyframe is a-, nothing loops, nothing over 4 s, reduced motion.
out="$(node --input-type=module -e '
import { readFileSync, readdirSync } from "node:fs";
const files = readdirSync("src/client/themes/a").filter((f) => f.endsWith(".css") && f !== "tokens.css");
if (!files.length) console.log("no theme A css");
for (const f of files) {
  const css = readFileSync(`src/client/themes/a/${f}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\((["\x27]).*?\1\)/g, "url()");
  for (const m of css.matchAll(/([^{};]+)\{/g)) {
    const prelude = m[1].trim();
    if (prelude.startsWith("@keyframes")) { if (!/^@keyframes a-/.test(prelude)) console.log(`${f}: keyframes not a-: ${prelude}`); continue; }
    if (prelude.startsWith("@")) continue;
    if (/^(from|to|\d+%)(\s*,\s*(from|to|\d+%))*$/.test(prelude)) continue;
    for (const sel of prelude.split(",").map((x) => x.trim())) {
      const classes = [...sel.matchAll(/\.([A-Za-z_][\w-]*)/g)].map((x) => x[1]);
      const inA = sel.includes("[data-layout=\x27a\x27]") || classes.some((c) => c.startsWith("a-"));
      if (classes.some((c) => !c.startsWith("a-")) && !inA) console.log(`${f}: rule outside theme A: ${sel}`);
    }
  }
  if (/infinite/.test(css)) console.log(`${f}: infinite`);
  for (const m of css.matchAll(/animation(?:-duration|-delay)?\s*:([^;]+);/g)) for (const t of m[1].matchAll(/(\d*\.?\d+)(ms|s)\b/g)) if (Number(t[1]) * (t[2] === "s" ? 1000 : 1) > 4000) console.log(`${f}: animation time over 4 s: ${m[0].trim()}`);
  if (!/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(css)) console.log(`${f}: no prefers-reduced-motion block`);
}
')"
report "$out" "theme A's css: every rule and keyframe is a-, nothing loops, nothing over 4 s, reduced motion handled"

# 9. The shots exist.
out="$([ -s plans/S15/shots/player-phone-role-card.png ] || echo "plans/S15/shots/player-phone-role-card.png missing"
for s in wait join join-new lobby lobby-avatars reference-roles role-card card-shown paper reference roster night morning day-turn day-last10 day-other day-silenced card card-published out end; do
  [ -s "plans/S15/shots/player-phone-$s-a.png" ] || echo "plans/S15/shots/player-phone-$s-a.png missing"
done
for s in none lobby lobby-avatars dealt night last10 dawn morning-dead morning-none morning-inquiry day-speaking day-challenge day-tally day-outcome midday lottery lottery-flipped card end; do
  [ -s "plans/S15/shots/public-tv-$s-a.png" ] || echo "plans/S15/shots/public-tv-$s-a.png missing"
done)"
report "$out" "the theme A shots exist"

# 10. No role name where none belongs; the end shots name every role; the dawn names the day.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S15/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const roles = JSON.parse(readFileSync("content/roles.json", "utf8"));
const names = Object.values(roles).map((r) => r.name_fa);
const entries = JSON.parse(readFileSync(file, "utf8"));
const find = (view, size, state) => entries.find((x) => x.view === view && x.size === size && x.state === state);
const quiet = [];
for (const s of ["role-card", "day-turn", "day-last10", "day-other", "day-silenced", "card", "card-published", "out", "night"]) quiet.push(["player", "phone", `${s}-a`]);
for (const s of ["day-speaking", "day-challenge", "day-tally", "day-outcome", "midday", "lottery", "lottery-flipped", "card"]) quiet.push(["public", "tv", `${s}-a`]);
for (const [view, size, state] of quiet) {
  const e = find(view, size, state);
  if (!e) { console.log(`no rendered text for ${view}-${size}-${state}`); continue; }
  if (!state.startsWith("night") && !e.texts.length) console.log(`no rendered text for ${view}-${size}-${state}`);
  for (const n of names) if (e.texts.some((t) => t.includes(n))) console.log(`${view}-${size}-${state} shows a role name: ${n}`);
}
const game = JSON.parse(readFileSync("tests/fixtures/games/end.json", "utf8"));
const dealt = game.events.find((e) => e.type === "RolesDealt")?.payload.assignments ?? {};
for (const [view, size] of [["player", "phone"], ["public", "tv"]]) {
  const e = find(view, size, "end-a");
  if (!e) { console.log(`no rendered text for ${view}-${size}-end-a`); continue; }
  for (const id of new Set(Object.values(dealt))) if (!e.texts.some((t) => t.includes(roles[id].name_fa))) console.log(`${view}-${size}-end-a does not show ${roles[id].name_fa}`);
}
const b = find("player", "phone", "role-card");
if (!b) console.log("no rendered text for player-phone-role-card (theme B)");
else for (const n of names) if (b.texts.some((t) => t.includes(n))) console.log(`player-phone-role-card shows a role name: ${n}`);
const dawn = find("public", "tv", "dawn-a");
if (!dawn || !dawn.texts.some((t) => t.includes("صبح روز"))) console.log("public-tv-dawn-a does not say «صبح روز»");
')"
report "$out" "no role name where none belongs; the end shots name every role; the dawn names the day"

# 11. Logical CSS only, no Intl digits, no browser dialogs; theme A never reads the day or night number from `n`.
out="$(
grep -rnE '(margin|padding|border)-(left|right)|(^|[[:space:];{])(left|right)[[:space:]]*:|text-align:[[:space:]]*(left|right)|float:[[:space:]]*(left|right)' --include='*.css' src/client 2>/dev/null | sed 's/^/physical CSS: /'
grep -rnE 'marginLeft|marginRight|paddingLeft|paddingRight' --include='*.tsx' src/client 2>/dev/null | sed 's/^/physical style: /'
grep -rnE 'Intl\.NumberFormat|toLocaleString' src/client 2>/dev/null | sed 's/^/locale digits: /'
grep -rnE '(^|[^A-Za-z0-9_])(confirm|alert|prompt)\(' --include='*.ts' --include='*.tsx' src/client 2>/dev/null | sed 's/^/browser dialog: /'
grep -rnE '(view|v)\.n\b|day\??\.n\b|\.day\.n\b' src/client/themes/a 2>/dev/null | sed 's/^/reads n: /'
)"
report "$out" "logical CSS only, no Intl digits, no browser dialogs, no n read in theme A"

# 12. Every public theme-A shot keeps the roster inside 1280x720, and nothing on the day stage runs into it
# (the shots run records the boxes in layout-a.json).
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S15/shots/layout-a.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const entries = JSON.parse(readFileSync(file, "utf8"));
const want = ["dealt", "last10", "dawn", "morning-dead", "morning-none", "morning-inquiry", "day-speaking", "day-challenge", "day-tally", "day-outcome", "lottery", "lottery-flipped", "card", "end"];
for (const s of want) {
  const e = entries.find((x) => x.name === `public-tv-${s}-a`);
  if (!e) console.log(`no layout for public-tv-${s}-a`);
  else if (!e.roster) console.log(`public-tv-${s}-a has no roster`);
}
if (entries.length < 19) console.log(`only ${entries.length} public theme-A shots measured`);
for (const e of entries) {
  if (e.viewport.width !== 1280 || e.viewport.height !== 720) console.log(`${e.name} was not shot at 1280x720`);
  if (e.roster && e.roster.bottom > 720) console.log(`${e.name}: the roster ends at ${e.roster.bottom} px, below 720`);
  if (e.roster && e.stageBottom !== null && e.stageBottom > e.roster.top) console.log(`${e.name}: the day stage ends at ${e.stageBottom} px, over the roster at ${e.roster.top}`);
}
')"
report "$out" "every public theme-A shot keeps the roster inside 1280x720, clear of the day stage"

[ "$fails" -eq 0 ] || { echo "FAIL: S15 checks ($fails)"; exit 1; }
echo "ok: S15 checks"
