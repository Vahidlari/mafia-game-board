#!/usr/bin/env bash
# S16 checks: build, e2e in Chromium and WebKit (every planned title passed), strings used exist and only the two approved
# keys are new, frozen folders untouched, earlier e2e titles kept, imports of theme C, theme B's data hooks in theme C,
# theme C's CSS rules and motion, the C shots, no role name where none belongs, logical CSS only, the laptop layout.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S16: $1"; }
ok() { echo "ok: S16: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }



# 1. Build and e2e in both browsers: the three theme specs and the earlier theme and challenge ones, then god-lobby.
npm run --silent build >/tmp/s16-build.log 2>&1 || { tail -20 /tmp/s16-build.log; fail "npm run build"; }
rm -f reports/e2e.xml reports/e2e-s16-a.xml
awake npm run --silent e2e -- --grep "@S15|@S16|@S22" >/tmp/s16-e2e.log 2>&1 || { tail -40 /tmp/s16-e2e.log; fail "npm run e2e (S15, S16, S22)"; }
[ -f reports/e2e.xml ] && cp reports/e2e.xml reports/e2e-s16-a.xml
awake npm run --silent e2e -- tests/e2e/god-lobby.spec.ts --grep "UX13" >/tmp/s16-e2e2.log 2>&1 || { tail -40 /tmp/s16-e2e2.log; fail "npm run e2e (god-lobby UX13)"; }
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const cases = [];
for (const file of ["reports/e2e-s16-a.xml", "reports/e2e.xml"]) {
  if (!existsSync(file)) { console.log(`${file} missing`); continue; }
  const xml = readFileSync(file, "utf8");
  for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
    const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
    for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
      const name = attrs.match(/\bname="([^"]*)"/)?.[1] ?? "";
      cases.push({ project, name: name.replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&quot;/g, "\"").replace(/&apos;/g, "\u0027"), passed: !/<(failure|error|skipped)\b/.test(inner) });
    }
  }
}
const titles = ["[UX10] God can pick «پرونده» when creating a game: all three themes are enabled with no «به‌زودی»; phones and the laptop show theme C\u0027s lobby; after dealing the theme is fixed", "[UX10] every player and public screen of a theme-C game is drawn by theme C: lobby, role card, night, morning, day, vote, midday, lottery, card, out and end", "[A5] in theme C the remaining time on the speaker\u0027s phone, God\u0027s console and the laptop agree within 300 ms", "[UX4] in theme C the fuse burns down with the remaining time and turns stamp red at 10 s, on the phone and the laptop", "[R24] in theme C an open accusation tally reaches the laptop only after God posts it; a closed vote never shows counts, only its outcome", "[R23] in theme C the laptop shows one face-down card per tied player, flips each called number, and exactly one is red", "[R16] in theme C only the drawer\u0027s phone shows the card before God publishes it; after publishing the laptop shows its name and text; other phones never show it", "[UX1] in theme C after «پایان بازی» the laptop\u0027s end scene finishes within 4 s and every page shows every role; each phone shows its own role and the winners", "[R32] in theme C a game with only Simple citizens and Simple mafia runs from lobby to the citizens\u0027 win", "[R26] in theme C a challenge before the first speaker and between two turns shows the fuse with P\u0027s name and the «چالش» pill without «توی نوبت»; during S\u0027s turn it says «توی نوبت S»; the highlight is only on the running timer\u0027s owner", "[UX10] in theme C the laptop keeps the polaroid roster inside 1280×720 with 12 and with 20 players, before the first speaker and in a turn: the stage ends above the roster, no text under 20 px, each «بیرون» stamp inside its photo and clear of the name, the speaker\u0027s name at least 56 px", "[UX10] in theme C the «بیرون» stamp thumps from scale 1.15 to 1 in 180 ms and the role card slides open in 200 to 300 ms", "[UX10] with reduced motion theme C only fades: no running animation changes transform", "[UX9] in theme C the timer, seats and counts show Persian digits and the timer digits use Markazi Text", "[SECRECY:player] in theme C, from dealing to before the end no phone\u0027s DOM holds a role name other than its own and the public ones, nor a card it did not draw before publishing", "[SECRECY:public] in theme C, from dealing to before the end the laptop\u0027s DOM holds no role name except public ones, no closed-vote count and no unpublished card"];
for (const title of titles) {
  const hits = cases.filter((c) => c.name.includes(title) && c.name.includes("@S16"));
  const bad = hits.filter((c) => !c.passed);
  const projects = new Set(hits.filter((c) => c.passed).map((c) => c.project));
  if (bad.length) console.log(`e2e not passed: ${title} (${bad.map((c) => c.project).join(", ")})`);
  else if (!(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not run and passed in both browsers: ${title}`);
}
for (const c of cases) if (!c.passed && /@S15|@S22|\[UX13\]/.test(c.name)) console.log(`e2e not passed: ${c.name.slice(0, 100)} (${c.project})`);
if (!cases.some((c) => c.name.includes("[UX13]"))) console.log("the god-lobby [UX13] case did not run");
')"
report "$out" "e2e titles 1-16 passed in Chromium and WebKit; every S15, S22 and god-lobby UX13 case that ran passed"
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

# 3. fa.json: every key at the base is unchanged; the new keys are exactly the two approved rows, text for text.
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
const approved = {};
const plan = readFileSync("plans/S16/plan.md", "utf8");
for (const m of plan.matchAll(/^\| `((?:player|public)\.[\w.]+)` \| ([^|]+?) \|/gm)) approved[m[1]] = m[2];
if (Object.keys(approved).length !== 2) console.log(`expected 2 approved rows in the plan, found ${Object.keys(approved).length}`);
for (const [k, v] of Object.entries(a)) if (b[k] !== v) console.log(`fa.json ${k} changed or was removed since the base commit`);
for (const k of Object.keys(b)) if (!(k in a) && !(k in approved)) console.log(`fa.json has a new key ${k} that is not approved`);
for (const [k, v] of Object.entries(approved)) if (b[k] !== v) console.log(`fa.json ${k} is not the approved text`);
')"
report "$out" "fa.json: the base keys are unchanged; the new keys are exactly the approved rows"

# 4. Frozen folders untouched since the base commit (the two shells and god/themes.ts are S16's). tests/review except game.spec.ts.
frozen=(src/client/shared src/client/themes/a src/client/themes/b src/engine src/views src/protocol src/server content assets tests/fixtures)
while IFS= read -r f; do
  case "$f" in src/client/god/themes.ts|src/client/player/PlayerApp.tsx|src/client/public/PublicApp.tsx|tests/review/game.spec.ts) ;; *) frozen+=("$f") ;; esac
done < <(git ls-files src/client/god src/client/player src/client/public tests/review; git ls-files -o --exclude-standard src/client/god src/client/player src/client/public tests/review)
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
report "$out" "shared, themes A and B, God (but themes.ts), the other player and public files, engine, views, protocol, server, content, assets and fixtures untouched"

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

# 5b. Of the earlier e2e spec and helper files, only god-lobby.spec.ts and theme-a.spec.ts changed, and every line they
# lost is a comment or names "c", theme.c or comingSoon.
out="$(BASE="$base" node --input-type=module -e '
import { execFileSync } from "node:child_process";
const base = process.env.BASE;
const changed = execFileSync("git", ["diff", "--name-only", base, "--", "tests/e2e"], { encoding: "utf8" }).split("\n").filter(Boolean);
for (const f of changed) {
  if (!["tests/e2e/god-lobby.spec.ts", "tests/e2e/theme-a.spec.ts"].includes(f)) console.log(`earlier e2e file changed: ${f}`);
  else {
    const diff = execFileSync("git", ["diff", "-U0", base, "--", f], { encoding: "utf8" }).split("\n");
    for (const l of diff) if (l.startsWith("-") && !l.startsWith("---") && !/^-\s*\/\//.test(l) && !/"c"|theme\.c|comingSoon/.test(l)) console.log(`${f}: a removed line is not about C: ${l.slice(0, 90)}`);
  }
}
')"
report "$out" "only god-lobby.spec.ts and theme-a.spec.ts changed among the earlier e2e files, and only their lines about C"

# 6. Imports: theme C takes from theme B only the new-player form, the reference page and the midday rule, nothing from
# theme A; only the two shells import theme C.
out="$(
grep -rnE "from '[./]*/b/" src/client/themes/c 2>/dev/null | grep -vE "/b/player/NewPlayer\.tsx'|/b/player/Reference\.tsx'|/b/public/midday\.ts'" | sed 's/^/theme C imports from B: /'
grep -rnE "from '[./]*/a/|themes/a/" src/client/themes/c 2>/dev/null | sed 's/^/theme C imports from A: /'
grep -rnE "themes/[ab]/|\.\./[ab]/" src/client/themes/c --include='*.css' 2>/dev/null | sed 's/^/theme C css imports A or B: /'
grep -rnE "themes/c/" src/client --include='*.ts' --include='*.tsx' 2>/dev/null | grep -vE "^src/client/themes/c/|^src/client/(player/PlayerApp|public/PublicApp)\.tsx:" | sed 's/^/imports theme C: /'
)"
report "$out" "theme C imports only the three allowed theme B parts and nothing from A; only the shells import theme C"

# 7. Theme B's data hooks are all in theme C; every C screen root says data-layout="c".
out="$(node --input-type=module -e '
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
const walk = (d) => readdirSync(d).flatMap((n) => { const f = path.join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
const b = [...walk("src/client/themes/b/player"), ...walk("src/client/themes/b/public"), "src/client/themes/b/Ring.tsx"].filter((f) => f.endsWith(".tsx") && !/NewPlayer\.tsx$|Reference\.tsx$/.test(f));
const a = walk("src/client/themes/c").filter((f) => f.endsWith(".tsx"));
const cText = a.map((f) => readFileSync(f, "utf8")).join("\n");
const names = new Set();
for (const f of b) for (const m of readFileSync(f, "utf8").matchAll(/\bdata-[a-z][a-z0-9-]*/g)) names.add(m[0]);
names.delete("data-latin");
for (const n of names) if (!cText.includes(n)) console.log(`theme C does not render ${n}`);
for (const f of a) { const t = readFileSync(f, "utf8"); if (t.includes("data-screen=") && !t.includes("data-layout=\"c\"")) console.log(`${f} sets data-screen without data-layout="c"`); }
if (names.size < 40) console.log(`only ${names.size} data hooks found in theme B`);
')"
report "$out" "theme C renders every data hook of theme B; its screens say data-layout=\"c\""

# 8. Theme C's CSS: every rule is in a c- context, every keyframe is c-, nothing loops, nothing over 4 s, reduced motion,
# the stamp's thump (scale 1.15, 180 ms), and no transition on the fuse.
out="$(node --input-type=module -e '
import { readFileSync, readdirSync } from "node:fs";
const files = readdirSync("src/client/themes/c").filter((f) => f.endsWith(".css") && f !== "tokens.css");
if (!files.length) console.log("no theme C css");
for (const f of files) {
  const raw = readFileSync(`src/client/themes/c/${f}`, "utf8");
  const css = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\((["\x27]).*?\1\)/g, "url()");
  for (const m of css.matchAll(/([^{};]+)\{/g)) {
    const prelude = m[1].trim();
    if (prelude.startsWith("@keyframes")) { if (!/^@keyframes c-/.test(prelude)) console.log(`${f}: keyframes not c-: ${prelude}`); continue; }
    if (prelude.startsWith("@")) continue;
    if (/^(from|to|\d+%)(\s*,\s*(from|to|\d+%))*$/.test(prelude)) continue;
    for (const sel of prelude.split(",").map((x) => x.trim())) {
      const classes = [...sel.matchAll(/\.([A-Za-z_][\w-]*)/g)].map((x) => x[1]);
      const inC = sel.includes("[data-layout=\x27c\x27]") || classes.some((c) => c.startsWith("c-"));
      if (classes.some((c) => !c.startsWith("c-")) && !inC) console.log(`${f}: rule outside theme C: ${sel}`);
    }
  }
  if (/infinite/.test(css)) console.log(`${f}: infinite`);
  for (const m of css.matchAll(/animation(?:-duration|-delay)?\s*:([^;]+);/g)) for (const t of m[1].matchAll(/(\d*\.?\d+)(ms|s)\b/g)) if (Number(t[1]) * (t[2] === "s" ? 1000 : 1) > 4000) console.log(`${f}: animation time over 4 s: ${m[0].trim()}`);
  if (!/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(css)) console.log(`${f}: no prefers-reduced-motion block`);
  const thump = [...css.matchAll(/@keyframes\s+(c-[\w-]+)\s*\{([\s\S]*?\}\s*)\}/g)].filter((k) => /scale\(1\.15\)/.test(k[2]));
  if (!thump.length) console.log(`${f}: no c- keyframe holds scale(1.15)`);
  for (const k of thump) if (![...css.matchAll(/animation\s*:([^;]+);/g)].some((a) => a[1].includes(k[1]) && /(^|\s)180ms(\s|$)/.test(a[1]))) console.log(`${f}: no animation using ${k[1]} runs 180ms`);
  for (const m of css.matchAll(/([^{};]*c-fuse[^{};]*)\{([^}]*)\}/g)) if (/transition/.test(m[2])) console.log(`${f}: transition on the fuse: ${m[1].trim()}`);
}
if (/transition/.test(readFileSync("src/client/themes/c/Fuse.tsx", "utf8"))) console.log("Fuse.tsx mentions transition");
')"
report "$out" "theme C's css: every rule and keyframe is c-, nothing loops, nothing over 4 s, reduced motion, the 180 ms thump, no transition on the fuse"

# 9. The shots exist.
out="$(for s in wait join join-new lobby lobby-avatars reference-roles role-card card-shown paper reference roster night morning day-turn day-last10 day-other day-silenced card card-published out end; do
  [ -s "plans/S16/shots/player-phone-$s-c.png" ] || echo "plans/S16/shots/player-phone-$s-c.png missing"
done
for s in none lobby lobby-avatars dealt night last10 dawn morning-dead morning-none morning-inquiry day-speaking day-challenge day-challenge-alone day-twelve day-twelve-speaking day-twenty day-tally day-outcome midday lottery lottery-flipped card end; do
  [ -s "plans/S16/shots/public-tv-$s-c.png" ] || echo "plans/S16/shots/public-tv-$s-c.png missing"
done)"
report "$out" "the theme C shots exist"

# 10. No role name where none belongs; the end shots name every role; the dawn names the day; the role card holds the stamp.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S16/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const roles = JSON.parse(readFileSync("content/roles.json", "utf8"));
const names = Object.values(roles).map((r) => r.name_fa);
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const entries = JSON.parse(readFileSync(file, "utf8"));
const find = (view, size, state) => entries.find((x) => x.view === view && x.size === size && x.state === state);
const quiet = [];
for (const s of ["role-card", "day-turn", "day-last10", "day-other", "day-silenced", "card", "card-published", "out", "night"]) quiet.push(["player", "phone", `${s}-c`]);
for (const s of ["day-speaking", "day-challenge", "day-challenge-alone", "day-twelve", "day-twelve-speaking", "day-twenty", "day-tally", "day-outcome", "midday", "lottery", "lottery-flipped", "card", "night"]) quiet.push(["public", "tv", `${s}-c`]);
for (const [view, size, state] of quiet) {
  const e = find(view, size, state);
  if (!e) { console.log(`no rendered text for ${view}-${size}-${state}`); continue; }
  if (!state.startsWith("night") && !e.texts.length) console.log(`no rendered text for ${view}-${size}-${state}`);
  for (const n of names) if (e.texts.some((t) => t.includes(n))) console.log(`${view}-${size}-${state} shows a role name: ${n}`);
}
const game = JSON.parse(readFileSync("tests/fixtures/games/end.json", "utf8"));
const dealt = game.events.find((e) => e.type === "RolesDealt")?.payload.assignments ?? {};
for (const [view, size] of [["player", "phone"], ["public", "tv"]]) {
  const e = find(view, size, "end-c");
  if (!e) { console.log(`no rendered text for ${view}-${size}-end-c`); continue; }
  for (const id of new Set(Object.values(dealt))) if (!e.texts.some((t) => t.includes(roles[id].name_fa))) console.log(`${view}-${size}-end-c does not show ${roles[id].name_fa}`);
}
const dawn = find("public", "tv", "dawn-c");
if (!dawn || !dawn.texts.some((t) => t.includes("صبح روز"))) console.log("public-tv-dawn-c does not say «صبح روز»");
const card = find("player", "phone", "role-card-c");
if (!card || !card.texts.some((t) => t.includes(fa.player.card.stamp))) console.log("player-phone-role-card-c does not hold the stamp text");
')"
report "$out" "no role name where none belongs; the end shots name every role; the dawn names the day; the role card holds the stamp"

# 11. Logical CSS only, no Intl digits, no browser dialogs; theme C never reads the day or night number from `n`.
out="$(
grep -rnE '(margin|padding|border)-(left|right)|(^|[[:space:];{])(left|right)[[:space:]]*:|text-align:[[:space:]]*(left|right)|float:[[:space:]]*(left|right)' --include='*.css' src/client 2>/dev/null | sed 's/^/physical CSS: /'
grep -rnE 'marginLeft|marginRight|paddingLeft|paddingRight' --include='*.tsx' src/client 2>/dev/null | sed 's/^/physical style: /'
grep -rnE 'Intl\.NumberFormat|toLocaleString' src/client 2>/dev/null | sed 's/^/locale digits: /'
grep -rnE '(^|[^A-Za-z0-9_])(confirm|alert|prompt)\(' --include='*.ts' --include='*.tsx' src/client 2>/dev/null | sed 's/^/browser dialog: /'
grep -rnE '(view|v)\.n\b|day\??\.n\b|\.day\.n\b' src/client/themes/c 2>/dev/null | sed 's/^/reads n: /'
)"
report "$out" "logical CSS only, no Intl digits, no browser dialogs, no n read in theme C"

# 12. Every public theme-C shot keeps the roster inside 1280x720, clear of the stage; the measures of layout-c.json.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S16/shots/layout-c.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const entries = JSON.parse(readFileSync(file, "utf8"));
const pub = entries.filter((e) => e.name.startsWith("public-tv-"));
const want = ["dealt", "last10", "dawn", "morning-dead", "morning-none", "morning-inquiry", "day-speaking", "day-challenge", "day-challenge-alone", "day-twelve", "day-twelve-speaking", "day-twenty", "day-tally", "day-outcome", "lottery", "lottery-flipped", "card", "end"];
const get = (s) => pub.find((x) => x.name === `public-tv-${s}-c`);
for (const s of want) {
  const e = get(s);
  if (!e) console.log(`no layout for public-tv-${s}-c`);
  else if (!e.roster) console.log(`public-tv-${s}-c has no roster`);
}
for (const e of pub) {
  if (e.viewport.width !== 1280 || e.viewport.height !== 720) console.log(`${e.name} was not shot at 1280x720`);
  if (e.roster && (e.roster.top < 0 || e.roster.bottom > 720)) console.log(`${e.name}: the roster spans ${e.roster.top} to ${e.roster.bottom} px, outside 0 to 720`);
  if (e.roster && e.stageBottom !== null && e.stageBottom > e.roster.top) console.log(`${e.name}: the stage ends at ${e.stageBottom} px, over the roster at ${e.roster.top}`);
  for (const x of e.small ?? []) console.log(`${e.name}: text under 20 px: ${x.size} px «${x.text}»`);
  for (const b of e.outBadges ?? []) if (!b.inside || !b.clearOfName) console.log(`${e.name}: an out stamp is ${b.inside ? "" : "not inside its photo "}${b.clearOfName ? "" : "over the name"}`);
  const running = !!e.ringRunning;
  if (!running && (e.speaking ?? []).length) console.log(`${e.name}: a player is highlighted with no running timer`);
  if (running && (e.speaking ?? []).length !== 1) console.log(`${e.name}: ${(e.speaking ?? []).length} players highlighted with a running timer, want exactly one`);
}
for (const s of ["day-tally", "day-outcome", "lottery", "lottery-flipped", "card"]) { const e = get(s); if (e && (e.speaking ?? []).length) console.log(`public-tv-${s}-c highlights a player`); }
for (const s of ["day-speaking", "day-twelve", "day-twenty"]) { const e = get(s); if (e && !(e.outBadges ?? []).length) console.log(`public-tv-${s}-c measures no out stamp`); }
for (const s of ["day-speaking", "day-challenge", "day-twelve", "day-twelve-speaking", "day-twenty"]) { const e = get(s); if (e && !(e.who && e.who.size >= 56 && e.who.seatSize >= 22)) console.log(`public-tv-${s}-c: speaker name ${e.who?.size} px or seat ${e.who?.seatSize} px is too small`); }
const phones = entries.filter((e) => e.name.startsWith("player-phone-"));
if (phones.length < 20) console.log(`only ${phones.length} player -c shots measured`);
for (const e of phones) if (e.overflowX !== false) console.log(`${e.name}: the page overflows sideways`);
')"
report "$out" "every public theme-C shot keeps the roster inside 1280x720, clear of the stage; the small-text, stamp, speaker and highlight measures hold; the phones do not overflow"

[ "$fails" -eq 0 ] || { echo "FAIL: S16 checks ($fails)"; exit 1; }
echo "ok: S16 checks"
