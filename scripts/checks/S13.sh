#!/usr/bin/env bash
# S13 checks: build, e2e in Chromium and WebKit (every planned title passed), strings used exist and match the plan
# rows, frozen folders and earlier fixtures untouched, the day shots, no role name where none belongs, logical CSS
# only, no browser dialogs and no white on God's screens.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S13: $1"; }
ok() { echo "ok: S13: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

# 1. Build and e2e in both browsers.
npm run --silent build >/tmp/s13-build.log 2>&1 || { tail -20 /tmp/s13-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep @S13 >/tmp/s13-e2e.log 2>&1 || { tail -40 /tmp/s13-e2e.log; fail "npm run e2e"; }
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
  ["[UX14] every key the engine exports (refusal, warning, registration, disabled, fake, chip, line, outcome) has Persian text in fa.json", 1],
  ["[R26] the round runs clockwise from the start seat, skips the silenced player with his chip, and Next names the following speaker", 2],
  ["[R26] a challenge pauses the long turn and it resumes with the same remaining time on screen; the icons then give the speaker-granted, challenge-taken, is-speaker and silenced reasons and send nothing", 2],
  ["[R26] pause and «۱۵ ثانیه بیشتر» change the timer on God\u0027s screen", 2],
  ["[UX6] no role name or secret-state word is in the DOM of the speaking, vote, defense, lottery and day-end screens; the dizzy voter has only a dot; holding the eye shows the roles and «امروز گیجه», and letting go removes them", 2],
  ["[UX5] undoing an applied vote or a called night needs the 1.5 s hold and a short press does nothing; a speaker start undoes with one tap", 2],
  ["[UX5] night-choice rows in the event log carry no step number", 2],
  ["[F2] fast mode switched on from the menu during the day advances the next night\u0027s steps", 2],
  ["[R21] with 9 living the sheet reads «۵ رأی از ۹ نفر لازمه»; 5 hands send a player to defense, 4 do not; one Apply sends two to defense", 2],
  ["[R27] with the Mayor in defense the midday screen is dark, names the Mayor and shows the no-effect chip; «کاری نکرد» opens the eyes-closed vote", 2],
  ["[R22] with 7 eligible voters, 3 and 3 entered shows «۶ رأی از ۷ وارد شده» and the tie; Apply starts the lottery", 2],
  ["[R23] app cards: shuffle, tap the called numbers until the red one; exactly one player is out", 2],
  ["[R23] paper cards: God taps the player who drew red", 2],
  ["[R3] a vote that reaches a win shows the banner before any card; God draws Beautiful Mind, guesses right, publishes, the drawer is back and the banner is gone", 2],
  ["[R20] the role picker lists every role in the game for any drawer; a mafia role for a mafia drawer is refused with «این نقش رو نمی‌شه حدس زد»", 2],
  ["[UX1] holding «پایان بازی» ends the game; God\u0027s console shows the winners and every role", 2],
  ["[SECRECY:public] through a whole day the public page holds no role name except public roles, and nothing of the Mayor call, the dizzy voter or the card\u0027s choice before publishing", 2],
  ["[SECRECY:player] through a whole day no phone holds a role name other than its own and the public ones", 2],
  ["[UX11] with art the role card shows the role\u0027s emblem and its name", 2],
];
for (const [title, least] of titles) {
  const hits = cases.filter((c) => c.name.startsWith(title) && c.name.includes("@S13"));
  const bad = hits.filter((c) => !c.passed);
  const projects = new Set(hits.filter((c) => c.passed).map((c) => c.project));
  if (bad.length) console.log(`e2e not passed: ${title} (${bad.map((c) => c.project).join(", ")})`);
  else if (hits.length < least) console.log(`e2e missing: ${title} (${hits.length} of at least ${least})`);
  else if (least === 2 && !(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not run in both browsers: ${title}`);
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

# 3. The plan rows (S13, and the S6 and S7 day rows it copies) are in fa.json text for text; no key from the base
#    commit changed.
base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const at = (o, key) => key.split(".").reduce((x, p) => x?.[p], o);
const rows = (file, from, to) => {
  const text = readFileSync(file, "utf8");
  const s = from ? text.indexOf(from) : 0;
  const e = to ? text.indexOf(to, s) : text.length;
  return text.slice(s, e).split("\n").filter((l) => l.startsWith("| `")).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
};
// A row names one key, or several: `a.b.c` / `.d` / `.e` (a leading dot keeps the previous prefix).
const keysOf = (cell) => {
  let prefix = "";
  return [...cell.matchAll(/`([^`]+)`/g)].map((m) => { const k = m[1]; if (k.startsWith(".")) return prefix + k.slice(1); prefix = k.slice(0, k.lastIndexOf(".") + 1); return k; });
};
let count = 0;
for (const cells of rows("plans/S13/plan.md", "## Persian strings", "## Reported")) {
  const keys = keysOf(cells[0]);
  const texts = keys.length === 1 ? [cells[1]] : cells[1].split(" / ");
  if (texts.length !== keys.length) { console.log(`${keys.join(" / ")} has ${texts.length} texts`); continue; }
  keys.forEach((key, i) => { count++; if (at(fa, key) !== texts[i]) console.log(`fa.json ${key} is not the plan text`); });
}
if (!count) console.log("no rows parsed from plans/S13/plan.md");
let day = 0;
for (const cells of [...rows("plans/S6/plan.md"), ...rows("plans/S7/plan.md")]) {
  const key = cells[0].match(/^`([^`]+)`/)?.[1] ?? "";
  if (!/^(disabled\.(speakerGranted|challengeTaken|silencedToday|isSpeaker)|chip\.(threshold|toDefense|eliminated|stays|tie|sumMismatch|notEligible|silencedSkip|silentDefense|challengeAfterSpoke|noDefense|mayorCall|mayorNoEffect|mayorDizzy))$/.test(key)) continue;
  day++;
  if (at(fa, key) !== cells[1]) console.log(`fa.json ${key} is not the plan text`);
}
if (day !== 18) console.log(`${day} of 18 day rows found in plans/S6 and S7`);
const old = JSON.parse(execFileSync("git", ["show", `${process.env.BASE}:src/client/fa.json`], { encoding: "utf8" }));
const walk = (node, key) => {
  if (typeof node === "string") { if (at(fa, key) !== node) console.log(`fa.json ${key} changed since the base commit`); return; }
  for (const [k, v] of Object.entries(node)) walk(v, key ? `${key}.${k}` : k);
};
walk(old, "");
')"
report "$out" "fa.json matches the plan rows; earlier keys unchanged"

# 4. Frozen folders and every earlier fixture untouched since the base commit (assets/ is left to integrity).
frozen=(src/client/shared/net src/client/player src/client/public src/client/themes src/engine src/views src/protocol src/server content)
for f in lobby dealt night morning day vote end lobbyOpen introManual dealtManual nightTwelve nightCard dayInsomnia dealtManualFull; do frozen+=("tests/fixtures/games/$f.json"); done
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
report "$out" "net module, player, public, themes, engine, views, protocol, server, content and earlier fixtures untouched"

# 5. The shots exist.
out="$(for s in day-start day-speaking day-challenge day-accusation day-defense day-midday day-elimination day-lottery day-card day-over day-eye end lobby-avatars; do
  [ -s "plans/S13/shots/god-phone-$s.png" ] || echo "plans/S13/shots/god-phone-$s.png missing"
done
[ -s plans/S13/shots/public-tv-lobby-avatars.png ] || echo "plans/S13/shots/public-tv-lobby-avatars.png missing"
for s in lobby-avatars reference-roles; do
  [ -s "plans/S13/shots/player-phone-$s.png" ] || echo "plans/S13/shots/player-phone-$s.png missing"
done)"
report "$out" "the day, end, avatar and reference shots exist"

# 6. No role name where none belongs; the eye, midday, the end screen and the reference page name roles.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S13/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const roles = JSON.parse(readFileSync("content/roles.json", "utf8"));
const names = Object.values(roles).map((r) => r.name_fa);
const entries = JSON.parse(readFileSync(file, "utf8"));
const named = (e) => names.filter((n) => e.texts.some((t) => t.includes(n)));
const find = (view, size, state) => entries.find((x) => x.view === view && x.size === size && x.state === state);
const quiet = [["god", "phone", "day-start"], ["god", "phone", "day-speaking"], ["god", "phone", "day-challenge"], ["god", "phone", "day-accusation"], ["god", "phone", "day-defense"], ["god", "phone", "day-elimination"], ["god", "phone", "day-lottery"], ["god", "phone", "day-over"], ["god", "phone", "lobby-avatars"], ["public", "tv", "lobby-avatars"], ["player", "phone", "lobby-avatars"]];
for (const [view, size, state] of quiet) {
  const e = find(view, size, state);
  if (!e || !e.texts.length) console.log(`no rendered text for ${view}-${size}-${state}`);
  else for (const n of named(e)) console.log(`${view}-${size}-${state} shows a role name: ${n}`);
}
for (const state of ["day-eye", "day-midday"]) {
  const e = find("god", "phone", state);
  if (!e || !named(e).length) console.log(`god-phone-${state} names no role`);
}
const end = find("god", "phone", "end");
if (!end) console.log("no rendered text for god-phone-end");
else {
  const game = JSON.parse(readFileSync("tests/fixtures/games/end.json", "utf8"));
  const dealt = game.events.find((e) => e.type === "RolesDealt")?.payload.assignments ?? {};
  for (const id of new Set(Object.values(dealt))) if (!end.texts.some((t) => t.includes(roles[id].name_fa))) console.log(`god-phone-end does not show ${roles[id].name_fa}`);
}
const ref = find("player", "phone", "reference-roles");
if (!ref) console.log("no rendered text for player-phone-reference-roles");
else for (const n of names) if (!ref.texts.some((t) => t.includes(n))) console.log(`player-phone-reference-roles does not show ${n}`);
')"
report "$out" "no role name where none belongs; the eye, midday, end and reference shots name roles"

# 7. The S10 test with no art is replaced.
out="$(grep -rn 'with no art the role card shows the fallback frame' tests/e2e | sed 's/^/still there: /')"
report "$out" "the S10 no-art role card test is gone"

# 8. Logical CSS only, no Intl digits, no browser dialogs, no white on God's screens.
out="$(
grep -rnE '(margin|padding|border)-(left|right)|(^|[[:space:];{])(left|right)[[:space:]]*:|text-align:[[:space:]]*(left|right)|float:[[:space:]]*(left|right)' --include='*.css' src/client 2>/dev/null | sed 's/^/physical CSS: /'
grep -rnE 'marginLeft|marginRight|paddingLeft|paddingRight' --include='*.tsx' src/client 2>/dev/null | sed 's/^/physical style: /'
grep -rnE 'Intl\.NumberFormat|toLocaleString' src/client 2>/dev/null | sed 's/^/locale digits: /'
grep -rnE '(^|[^A-Za-z0-9_])(confirm|alert|prompt)\(' --include='*.ts' --include='*.tsx' src/client 2>/dev/null | sed 's/^/browser dialog: /'
grep -niE '#fff(fff)?([^0-9a-f]|$)|(^|[^-a-z])white([^-a-z]|$)' src/client/god/god.css | sed 's/^/white: god.css:/'
)"
report "$out" "logical CSS only, no Intl digits, no browser dialogs, no white in god.css"

[ "$fails" -eq 0 ] || { echo "FAIL: S13 checks ($fails)"; exit 1; }
echo "ok: S13 checks"
