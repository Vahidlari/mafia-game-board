#!/usr/bin/env bash
# S14 checks: build, e2e in Chromium and WebKit (every planned title passed), strings used exist and match the plan
# rows, frozen folders and earlier fixtures untouched, the day, card and end shots, no role name where none belongs,
# no `n` read in player or public code, logical CSS only, no browser dialogs.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S14: $1"; }
ok() { echo "ok: S14: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

# 1. Build and e2e in both browsers.
npm run --silent build >/tmp/s14-build.log 2>&1 || { tail -20 /tmp/s14-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep @S14 >/tmp/s14-e2e.log 2>&1 || { tail -40 /tmp/s14-e2e.log; fail "npm run e2e"; }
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
  ["[UX9] the phone header reads «روز ۲» by day, «صبح روز ۲» in the morning, «شب ۲» at night and «شب معارفه» on night 0; the laptop dawn reads «صبح روز ۲»", 2],
  ["[A5] the remaining time on the speaker\u0027s phone, God\u0027s console and the laptop agree within 300 ms", 2],
  ["[UX4] the ring turns saffron at 10 s: turquoise at 11 s, saffron at 9 s", 2],
  ["[UX4] the phone vibrates once when its own timer reaches zero", 2],
  ["[R26] during a challenge the challenger\u0027s phone shows «وقت چالش توئه», the speaker\u0027s phone shows his turn waiting, others show «نوبتِ» the speaker; the laptop shows the challenge panel", 2],
  ["[R25] a silenced player\u0027s phone says so; in defense his ring runs with «امروز ساکتی؛ این وقت بی‌حرف می‌گذره.»", 2],
  ["[R24] an open accusation tally reaches the laptop only after God posts it; a closed vote never shows counts, only its outcome", 2],
  ["[R27] with two in defense the laptop shows the midday scene after the last defense and during the closed vote; it ends with the outcome", 2],
  ["[R23] the laptop shows one face-down card per tied player, flips each called number, and exactly one is red", 2],
  ["[R16] only the drawer\u0027s phone shows the card before God publishes it; after publishing the laptop shows its name and text; other phones never show it", 2],
  ["[R16] the laptop shows a published card only on its day: not before God publishes it, gone at night, in the next morning and the next day; a new draw stays hidden until God publishes it", 2],
  ["[R20] after a right Beautiful Mind guess the named player\u0027s role is a tag on every phone and the laptop", 2],
  ["[UX8] a phoneless player\u0027s timer is on the laptop with his name and seat", 2],
  ["[R34] an eliminated player\u0027s phone shows «این بازی برای تو تموم شد…» and the roster, and no more roles than before", 2],
  ["[UX1] after «پایان بازی» the laptop plays the end scene of the winners and every page shows every role; each phone shows its own role and the winners", 2],
  ["[R32] a game with only Simple citizens and Simple mafia runs from lobby to the citizens\u0027 win", 2],
  ["[UX4] pausing or extending the own timer near its end does not buzz", 2],
  ["[R34] a game ended right after the night call still shows the end scene with every role on the laptop and the phones", 2],
  ["[SECRECY:player] from dealing to before the end no phone\u0027s DOM holds a role name other than its own and the public ones, nor a card it did not draw before publishing", 2],
  ["[SECRECY:public] from dealing to before the end the laptop\u0027s DOM holds no role name except public ones, no closed-vote count and no unpublished card", 2],
];
for (const [title, least] of titles) {
  const hits = cases.filter((c) => c.name.includes(title) && c.name.includes("@S14"));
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

# 3. The plan rows are in fa.json text for text; no key from the base commit changed.
base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const at = (o, key) => key.split(".").reduce((x, p) => x?.[p], o);
const text = readFileSync("plans/S14/plan.md", "utf8");
const s = text.indexOf("## Persian strings");
const e = text.indexOf("## Reported", s);
const rows = text.slice(s, e).split("\n").filter((l) => l.startsWith("| `")).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
const keysOf = (cell) => {
  let prefix = "";
  return [...cell.matchAll(/`([^`]+)`/g)].map((m) => { const k = m[1]; if (k.startsWith(".")) return prefix + k.slice(1); prefix = k.slice(0, k.lastIndexOf(".") + 1); return k; });
};
let count = 0;
for (const cells of rows) {
  const keys = keysOf(cells[0]);
  const texts = keys.length === 1 ? [cells[1]] : cells[1].split(" / ");
  if (texts.length !== keys.length) { console.log(`${keys.join(" / ")} has ${texts.length} texts`); continue; }
  keys.forEach((key, i) => { count++; if (at(fa, key) !== texts[i]) console.log(`fa.json ${key} is not the plan text`); });
}
if (count !== 59) console.log(`${count} of 59 plan keys parsed from plans/S14/plan.md`);
const old = JSON.parse(execFileSync("git", ["show", `${process.env.BASE}:src/client/fa.json`], { encoding: "utf8" }));
const walk = (node, key) => {
  if (typeof node === "string") { if (at(fa, key) !== node) console.log(`fa.json ${key} changed since the base commit`); return; }
  for (const [k, v] of Object.entries(node)) walk(v, key ? `${key}.${k}` : k);
};
walk(old, "");
')"
report "$out" "fa.json matches the plan rows; earlier keys unchanged"

# 4. Frozen folders and every earlier fixture untouched since the base commit.
frozen=(src/client/shared/net src/client/god src/client/themes/a src/client/themes/c src/client/shared/TimerRing.tsx src/engine src/views src/protocol src/server content assets)
for f in lobby dealt night morning day vote end lobbyOpen introManual dealtManual nightTwelve nightCard dayInsomnia dealtManualFull lobbyAvatars dayTen; do frozen+=("tests/fixtures/games/$f.json"); done
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
report "$out" "net module, God, themes A and C, TimerRing, engine, views, protocol, server, content, assets and earlier fixtures untouched"

# 5. The shots exist.
out="$(for s in day-turn day-last10 day-other day-silenced card card-published out end night; do
  [ -s "plans/S14/shots/player-phone-$s.png" ] || echo "plans/S14/shots/player-phone-$s.png missing"
done
for s in day-speaking day-challenge day-tally day-outcome midday lottery lottery-flipped card end dawn; do
  [ -s "plans/S14/shots/public-tv-$s.png" ] || echo "plans/S14/shots/public-tv-$s.png missing"
done)"
report "$out" "the phone and laptop day, card and end shots exist"

# 6. No role name where none belongs; the end shots name every role; the dawn names the day.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S14/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const roles = JSON.parse(readFileSync("content/roles.json", "utf8"));
const names = Object.values(roles).map((r) => r.name_fa);
const entries = JSON.parse(readFileSync(file, "utf8"));
const find = (view, size, state) => entries.find((x) => x.view === view && x.size === size && x.state === state);
const quiet = [];
for (const s of ["day-turn", "day-last10", "day-other", "day-silenced", "card", "card-published", "out", "night"]) quiet.push(["player", "phone", s]);
for (const s of ["day-speaking", "day-challenge", "day-tally", "day-outcome", "midday", "lottery", "lottery-flipped", "card"]) quiet.push(["public", "tv", s]);
for (const [view, size, state] of quiet) {
  const e = find(view, size, state);
  if (!e) { console.log(`no rendered text for ${view}-${size}-${state}`); continue; }
  if (state !== "night" && !e.texts.length) console.log(`no rendered text for ${view}-${size}-${state}`);
  for (const n of names) if (e.texts.some((t) => t.includes(n))) console.log(`${view}-${size}-${state} shows a role name: ${n}`);
}
const game = JSON.parse(readFileSync("tests/fixtures/games/end.json", "utf8"));
const dealt = game.events.find((e) => e.type === "RolesDealt")?.payload.assignments ?? {};
for (const [view, size] of [["player", "phone"], ["public", "tv"]]) {
  const e = find(view, size, "end");
  if (!e) { console.log(`no rendered text for ${view}-${size}-end`); continue; }
  for (const id of new Set(Object.values(dealt))) if (!e.texts.some((t) => t.includes(roles[id].name_fa))) console.log(`${view}-${size}-end does not show ${roles[id].name_fa}`);
}
const dawn = find("public", "tv", "dawn");
if (!dawn || !dawn.texts.some((t) => t.includes("صبح روز"))) console.log("public-tv-dawn does not say «صبح روز»");
')"
report "$out" "no role name where none belongs; the end shots name every role; the dawn names the day"

# 7. Player and public code never read the day or night number from `n`.
out="$(grep -rnE '(view|v)\.n\b|day\??\.n\b|\.day\.n\b' src/client/themes/b/public src/client/themes/b/player src/client/player src/client/public 2>/dev/null | sed 's/^/reads n: /')"
report "$out" "the player and public code read dayNumber and nightNumber only"

# 8. Logical CSS only, no Intl digits, no browser dialogs.
out="$(
grep -rnE '(margin|padding|border)-(left|right)|(^|[[:space:];{])(left|right)[[:space:]]*:|text-align:[[:space:]]*(left|right)|float:[[:space:]]*(left|right)' --include='*.css' src/client 2>/dev/null | sed 's/^/physical CSS: /'
grep -rnE 'marginLeft|marginRight|paddingLeft|paddingRight' --include='*.tsx' src/client 2>/dev/null | sed 's/^/physical style: /'
grep -rnE 'Intl\.NumberFormat|toLocaleString' src/client 2>/dev/null | sed 's/^/locale digits: /'
grep -rnE '(^|[^A-Za-z0-9_])(confirm|alert|prompt)\(' --include='*.ts' --include='*.tsx' src/client 2>/dev/null | sed 's/^/browser dialog: /'
)"
report "$out" "logical CSS only, no Intl digits, no browser dialogs"

[ "$fails" -eq 0 ] || { echo "FAIL: S14 checks ($fails)"; exit 1; }
echo "ok: S14 checks"
