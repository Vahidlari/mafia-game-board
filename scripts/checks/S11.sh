#!/usr/bin/env bash
# S11 checks: build, e2e in Chromium and WebKit (every planned title passed), strings used exist and match the plan
# tables, frozen folders untouched, the night and morning shots, no role name where none belongs, no command sent by
# a phone or the laptop, logical CSS only, no confirm dialogs, no endless animation and no white on God's night.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S11: $1"; }
ok() { echo "ok: S11: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Build and e2e in both browsers.
npm run --silent build >/tmp/s11-build.log 2>&1 || { tail -20 /tmp/s11-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
npm run --silent e2e -- --grep @S11 >/tmp/s11-e2e.log 2>&1 || { tail -40 /tmp/s11-e2e.log; fail "npm run e2e"; }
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
  ["[UX14] every night key the engine returns (disabled, fake, chip, line, outcome; day keys left to S13) has Persian text in fa.json", 1],
  ["[F2] the God override options match what the engine accepts for each line kind", 1],
  ["[F2] two scripted 12-player nights: Die-hard shield, Joker mark and flipped answer, Seller purchase, then a Doctor save and the fake wakes they cause", 2],
  ["[UX6] a fake-wake step shows the pause bar for the duration stored in NightStarted, and Next is not blocked", 2],
  ["[UX6] God\u0027s night screens show no white text or background", 2],
  ["[UX6] the night overview shows every role and state; the morning panel shows no role name and no overview", 2],
  ["[F2] fast mode advances 1.2 s after a tap on a real step; undo in the toast keeps the step; fake wakes and the Detective\u0027s step wait for Next", 2],
  ["[F2] a Final Shot night starts with the drawer\u0027s step offering every living player; the mafia step says there is no shot", 2],
  ["[F2] with paper cards and a full first night, night 1 starts with the registration steps", 2],
  ["[F2] an Insomnia night takes God straight to the start seats; no step is shown", 2],
  ["[F3] the morning is published item by item, each with its narrator line, and the start seats come after the last item", 2],
  ["[UX5] overriding a death line changes the morning\u0027s dead list", 2],
  ["[UX5] undoing a published morning item needs a 1.5 s hold; a short press does nothing; the public page returns to the earlier state", 2],
  ["[UX1] a win after the night shows the banner on God\u0027s console only; holding «پایان بازی» ends the game", 2],
  ["[SECRECY:public] nobody shows as dead on the public page until God publishes «dead»; the inquiry list shows roles and no names", 2],
  ["[SECRECY:player] no player page receives a view frame during the night steps; at morning the phone shows the roster and no role name", 2],
  ["[UX4] the player and public pages send no command frame through night and morning", 2],
];
for (const [title, least] of titles) {
  const hits = cases.filter((c) => c.name.startsWith(title) && c.name.includes("@S11"));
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
const rows = (file) => readFileSync(file, "utf8").split("\n").filter((l) => l.startsWith("| `"))
  .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
let count = 0;
for (const cells of rows("plans/S11/plan.md")) {
  const keys = [...cells[0].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const texts = keys.length === 1 ? [cells[1]] : cells[1].split(" / ");
  if (texts.length !== keys.length) { console.log(`${keys.join(" / ")} has ${texts.length} texts`); continue; }
  keys.forEach((key, i) => { count++; if (at(fa, key) !== texts[i]) console.log(`fa.json ${key} is not the plan text`); });
}
if (!count) console.log("no rows parsed from plans/S11/plan.md");
let night = 0;
for (const cells of [...rows("plans/S4/plan.md"), ...rows("plans/S7/plan.md")]) {
  const key = cells[0].match(/^`([^`]+)`/)?.[1] ?? "";
  if (!/^(disabled|fake|chip|line|outcome)\./.test(key) || key === "chip.mayorDizzy") continue;
  night++;
  if (at(fa, key) !== cells[1]) console.log(`fa.json ${key} is not the plan text`);
}
if (!night) console.log("no night rows parsed from plans/S4 and S7");
const old = JSON.parse(execFileSync("git", ["show", `${process.env.BASE}:src/client/fa.json`], { encoding: "utf8" }));
const walk = (node, key) => {
  if (typeof node === "string") { if (at(fa, key) !== node) console.log(`fa.json ${key} changed since the base commit`); return; }
  for (const [k, v] of Object.entries(node)) walk(v, key ? `${key}.${k}` : k);
};
walk(old, "");
')"
report "$out" "fa.json matches the plan rows; earlier keys unchanged"

# 4. Frozen folders and the ten earlier fixtures untouched since the base commit (assets/ is left to integrity).
frozen=(src/client/shared/net src/client/themes/a src/client/themes/c src/engine src/views src/protocol src/server content)
for f in lobby dealt night morning day vote end lobbyOpen introManual dealtManual; do frozen+=("tests/fixtures/games/$f.json"); done
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
report "$out" "net module, themes a and c, engine, views, protocol, server, content and earlier fixtures untouched"

# 5. The shots exist.
out="$(for s in night-step night-fake night-detective night-card night-option night-overview night-resolution morning morning-win insomnia log; do
  [ -s "plans/S11/shots/god-phone-$s.png" ] || echo "plans/S11/shots/god-phone-$s.png missing"
done
for s in dawn morning-dead morning-none morning-inquiry; do
  [ -s "plans/S11/shots/public-tv-$s.png" ] || echo "plans/S11/shots/public-tv-$s.png missing"
done
[ -s plans/S11/shots/player-phone-morning.png ] || echo "plans/S11/shots/player-phone-morning.png missing")"
report "$out" "the night and morning shots exist"

# 6. No role name where none belongs; the night step names at least one.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S11/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const names = Object.values(JSON.parse(readFileSync("content/roles.json", "utf8"))).map((r) => r.name_fa);
const entries = JSON.parse(readFileSync(file, "utf8"));
const named = (e) => e.texts.filter((t) => names.some((n) => t.includes(n)));
const quiet = [["player", "morning"], ["god", "morning"], ["god", "morning-win"], ["god", "insomnia"], ["god", "log"]];
for (const [view, state] of quiet) {
  const e = entries.find((x) => x.view === view && x.state === state);
  if (!e || !e.texts.length) console.log(`no rendered text for ${view}-phone-${state}`);
  else for (const text of named(e)) console.log(`${view}-phone-${state} shows a role name: ${text}`);
}
for (const e of entries.filter((x) => x.view === "public" && x.state !== "morning-inquiry")) {
  for (const text of named(e)) console.log(`public-${e.size}-${e.state} shows a role name: ${text}`);
}
const step = entries.find((x) => x.view === "god" && x.state === "night-step");
if (!step || !named(step).length) console.log("god-phone-night-step names no role");
')"
report "$out" "no role name where none belongs; the night step shows roles"

# 7. A phone and the laptop never send a command (UX4).
out="$(grep -rnF '.command(' src/client/player src/client/public src/client/themes/b | sed 's/^/command sent: /')"
report "$out" "no command sent from player, public or theme B code"

# 8. Logical CSS only, no Intl digits, no browser dialogs.
out="$(
grep -rnE '(margin|padding|border)-(left|right)|(^|[[:space:];{])(left|right)[[:space:]]*:|text-align:[[:space:]]*(left|right)|float:[[:space:]]*(left|right)' --include='*.css' src/client 2>/dev/null | sed 's/^/physical CSS: /'
grep -rnE 'marginLeft|marginRight|paddingLeft|paddingRight' --include='*.tsx' src/client 2>/dev/null | sed 's/^/physical style: /'
grep -rnE 'Intl\.NumberFormat|toLocaleString' src/client 2>/dev/null | sed 's/^/locale digits: /'
grep -rnE '(^|[^A-Za-z0-9_])(confirm|alert|prompt)\(' --include='*.ts' --include='*.tsx' src/client 2>/dev/null | sed 's/^/browser dialog: /'
)"
report "$out" "logical CSS only, no Intl digits, no browser dialogs"

# 9. Nothing loops on the laptop (decision 10) and God's sheet has no white (UX6).
out="$(
grep -n 'infinite' src/client/themes/b/b.css | sed 's/^/endless animation: b.css:/'
grep -niE '#fff(fff)?([^0-9a-f]|$)|(^|[^-a-z])white([^-a-z]|$)' src/client/god/god.css | sed 's/^/white: god.css:/'
)"
report "$out" "no endless animation in theme B; no white in god.css"

[ "$fails" -eq 0 ] || { echo "FAIL: S11 checks ($fails)"; exit 1; }
echo "ok: S11 checks"
