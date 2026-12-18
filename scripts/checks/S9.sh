#!/usr/bin/env bash
# S9 checks: build, e2e in Chromium and WebKit (every planned title passed in both), strings used exist and match
# the plan tables, nothing changed outside the client, the God shots, no role name in the pre-deal shots, logical
# CSS only and no confirm dialogs.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S9: $1"; }
ok() { echo "ok: S9: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Build and e2e in both browsers.
npm run --silent build >/tmp/s9-build.log 2>&1 || { tail -20 /tmp/s9-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
npm run --silent e2e -- --grep @S9 >/tmp/s9-e2e.log 2>&1 || { tail -40 /tmp/s9-e2e.log; fail "npm run e2e"; }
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
  ["[UX14] every engine refusal, warning and registration key and every server key has Persian text in fa.json", 1],
  ["[UX13] God pairs, the create screen pre-selects B with A and C greyed, and the public page takes theme b", 2],
  ["[UX8] four phones join and God adds two phoneless players, one saved and one new; the lobby shows who has a phone", 2],
  ["[UX8] God replaces a player\u0027s photo with a JPEG made on a canvas and removes it again", 2],
  ["[UX8] God releases a claim and the phone\u0027s player shows as without a phone", 2],
  ["[F1] eight players with four mafia show the refusal and confirm is disabled", 2],
  ["[F1] twelve players with two mafia confirm with the mafia warning visible", 2],
  ["[UX3] tapping C, A, F, B, E, D gives seats 1 to 6 in that order; undo last removes D", 2],
  ["[UX3] moving B from seat 4 to seat 2 shifts the seats in between", 2],
  ["[F1] the deal button shows why it waits, then deals automatically", 2],
  ["[UX6] the lobby, seats and dealt screens show no role name; the intro night shows the mafia roles", 2],
  ["[UX8] show one role: the card shows the role only while held, and release returns to the console", 2],
  ["[UX2] manual registration with 3 of 4 mafia shows «مافیا: ۳ از ۴» and day 1 is disabled; the fourth enables it", 2],
  ["[UX2] tapping two players on the Doctor step shows the Doctor tapped twice; tapping one again clears it", 2],
  ["[UX5] an action shows the undo toast and undo takes back the last seat; a phone joining hides the toast", 2],
  ["[UX5] undoing a deal needs the hold; a short press does nothing", 2],
  ["[UX5] undoing the deal (manual, one phone) needs the hold and does not say phones showed roles", 2],
  ["[UX5] undoing the deal (auto, no phone) needs the hold and does not say phones showed roles", 2],
  ["[UX6] with paper cards the ribbon shows no side counts until every role is registered", 2],
  ["[UX2] at the end of a manual intro night the unregistered roles are one chip that expands, and the start seats are on screen", 2],
  ["[UX5] close game: an early release does nothing; a 1.5 s hold shows the create screen and the closed toast", 2],
  ["[SECRECY:player] after close, a phone page shows no role name and holds no token for the game", 2],
  ["[SECRECY:public] through lobby, deal, intro night and close, the public page text holds no role name", 2],
  ["[UX8] after dealing, a phone claiming an unclaimed player shows God the claim hint with his name; nothing waits on it", 2],
  ["[UX7] a second God device asks and the first allows it from the game console", 2],
];
for (const [title, least] of titles) {
  const hits = cases.filter((c) => c.name.startsWith(title) && c.name.includes("@S9"));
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

# 3. fa.json matches the plan tables, text for text.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const tables = [
  ["S3", /^(refusal|warning|registration)\.\w+$/],
  ["S4", /^refusal\.\w+$/],
  ["S6", /^refusal\.\w+$/],
  ["S7", /^refusal\.\w+$/],
  ["S8", /^(refusal\.\w+|god\.(closeGame|closeGameHold|gameClosed))$/],
  ["S9", /^(common|god)\.[\w.]+$/],
];
for (const [step, want] of tables) {
  let rows = 0;
  for (const line of readFileSync(`plans/${step}/plan.md`, "utf8").split("\n")) {
    if (!line.startsWith("| `")) continue;
    const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const keys = [...cells[0].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    if (!keys.length || !keys.every((k) => want.test(k))) continue;
    const texts = keys.length === 1 ? [cells[1]] : cells[1].split(" / ");
    if (texts.length !== keys.length) { console.log(`${step}: ${keys.join(" / ")} has ${texts.length} texts`); continue; }
    keys.forEach((key, i) => {
      rows++;
      const have = key.split(".").reduce((o, p) => o?.[p], fa);
      if (have !== texts[i]) console.log(`fa.json ${key} is not the ${step} plan text`);
    });
  }
  if (!rows) console.log(`no rows parsed from plans/${step}/plan.md`);
}
')"
report "$out" "fa.json matches the plan tables"

# 4. Nothing changed outside the client since the base commit.
base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
if [ -z "$base" ]; then
  fail "plans/ACTIVE has no base commit"
else
  frozen=(src/client/shared/net src/engine src/views src/protocol src/server content)
  for f in lobby dealt night morning day vote end; do frozen+=("tests/fixtures/games/$f.json"); done
  out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
  report "$out" "net module, engine, views, protocol, server, content and the S8 fixtures untouched"
fi

# 5. The God shots exist.
out="$(for s in create lobby add setup-refused setup-warning seats dealt claim show-role intro-auto intro-manual intro-end menu toast; do
  [ -s "plans/S9/shots/god-phone-$s.png" ] || echo "plans/S9/shots/god-phone-$s.png missing"
done)"
report "$out" "the God shots exist"

# 6. No role name on the lobby, add, seats, dealt and claim shots.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S9/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const names = Object.values(JSON.parse(readFileSync("content/roles.json", "utf8"))).map((r) => r.name_fa);
const entries = JSON.parse(readFileSync(file, "utf8"));
for (const state of ["lobby", "add", "seats", "dealt", "claim"]) {
  const entry = entries.find((e) => e.view === "god" && e.size === "phone" && e.state === state);
  if (!entry || !entry.texts.length) { console.log(`no rendered text for god-phone-${state}`); continue; }
  for (const text of entry.texts) for (const name of names) if (text.includes(name)) console.log(`god-phone-${state} shows a role name: ${text}`);
}
')"
report "$out" "no role name in the pre-deal and dealt shots"

# 7. Logical CSS only, no Intl digits, no browser dialogs.
out="$(
grep -rnE '(margin|padding|border)-(left|right)|(^|[[:space:];{])(left|right)[[:space:]]*:|text-align:[[:space:]]*(left|right)|float:[[:space:]]*(left|right)' --include='*.css' src/client 2>/dev/null | sed 's/^/physical CSS: /'
grep -rnE 'marginLeft|marginRight|paddingLeft|paddingRight' --include='*.tsx' src/client 2>/dev/null | sed 's/^/physical style: /'
grep -rnE 'Intl\.NumberFormat|toLocaleString' src/client 2>/dev/null | sed 's/^/locale digits: /'
grep -rnE '(^|[^A-Za-z0-9_])(confirm|alert|prompt)\(' --include='*.ts' --include='*.tsx' src/client 2>/dev/null | sed 's/^/browser dialog: /'
)"
report "$out" "logical CSS only, no Intl digits, no browser dialogs"

[ "$fails" -eq 0 ] || { echo "FAIL: S9 checks ($fails)"; exit 1; }
echo "ok: S9 checks"
