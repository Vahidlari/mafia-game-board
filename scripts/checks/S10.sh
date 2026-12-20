#!/usr/bin/env bash
# S10 checks: build, e2e in Chromium and WebKit (every planned title passed), strings used exist and match the plan
# table, frozen folders untouched, the phone and laptop shots, no role name where none belongs, no command sent by a
# phone or the laptop, logical CSS only and no confirm dialogs.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S10: $1"; }
ok() { echo "ok: S10: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Build and e2e in both browsers.
npm run --silent build >/tmp/s10-build.log 2>&1 || { tail -20 /tmp/s10-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
npm run --silent e2e -- --grep @S10 >/tmp/s10-e2e.log 2>&1 || { tail -40 /tmp/s10-e2e.log; fail "npm run e2e"; }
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
  ["[UX11] art lookup: a role missing from the manifest gives the fallback; an entry gives its file", 1],
  ["[F1] the client\u0027s role order and sides match the engine", 1],
  ["[UX8] a new player joins with a name and lands in the lobby; the public screen shows the avatar", 2],
  ["[UX9] a duplicate name is refused with «این نام گرفته شده» and the sheet stays open", 2],
  ["[UX8] a new player\u0027s photo is shrunk on a canvas to at most 512 px and shows on the phone and the public screen", 2],
  ["[UX8] a profile claimed by one phone is greyed on a second phone and cannot be tapped", 2],
  ["[UX8] the phone offers its last profile first in the next game", 2],
  ["[UX8] after God closes the game the phone shows the closed line and the join view", 2],
  ["[UX4] the card shows the own role only while held, hides on release and by itself after 4 s", 2],
  ["[UX11] with no art the role card shows the fallback frame with the role name", 2],
  ["[SECRECY:player] after automatic dealing no phone page ever holds another player\u0027s role name", 2],
  ["[SECRECY:player] with paper cards the phone shows no role until the introduction night ends", 2],
  ["[UX8] reloading the player page returns to the same screen, the reference page included, without rejoining", 2],
  ["[UX4] the reference page shows the own role\u0027s text, all 14 roles and the glossary", 2],
  ["[UX4] the roster is in seat order, marks who is out and shows only public roles", 2],
  ["[UX4] at night the phone shows only the dark screen", 2],
  ["[UX4] the player and public pages send no command frame from join to close", 2],
  ["[UX9] the public lobby shows the QR SVG and the address in an LTR box with Latin digits, and no PIN", 2],
  ["[SECRECY:public] through no game, lobby, deal, night and close, the public page holds no role name and no PIN", 2],
];
for (const [title, least] of titles) {
  const hits = cases.filter((c) => c.name.startsWith(title) && c.name.includes("@S10"));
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

# 3. The plan table is in fa.json text for text; no key from the base commit changed.
base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const fa = JSON.parse(readFileSync("src/client/fa.json", "utf8"));
const at = (o, key) => key.split(".").reduce((x, p) => x?.[p], o);
let rows = 0;
for (const line of readFileSync("plans/S10/plan.md", "utf8").split("\n")) {
  if (!line.startsWith("| `")) continue;
  const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const keys = [...cells[0].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const texts = keys.length === 1 ? [cells[1]] : cells[1].split(" / ");
  if (texts.length !== keys.length) { console.log(`${keys.join(" / ")} has ${texts.length} texts`); continue; }
  keys.forEach((key, i) => { rows++; if (at(fa, key) !== texts[i]) console.log(`fa.json ${key} is not the plan text`); });
}
if (!rows) console.log("no rows parsed from plans/S10/plan.md");
const old = JSON.parse(execFileSync("git", ["show", `${process.env.BASE}:src/client/fa.json`], { encoding: "utf8" }));
const walk = (node, key) => {
  if (typeof node === "string") { if (at(fa, key) !== node) console.log(`fa.json ${key} changed since the base commit`); return; }
  for (const [k, v] of Object.entries(node)) walk(v, key ? `${key}.${k}` : k);
};
walk(old, "");
')"
report "$out" "fa.json matches the plan table; earlier keys unchanged"

# 4. Frozen folders and the nine earlier fixtures untouched since the base commit.
frozen=(src/client/shared/net src/client/god src/client/themes/a src/client/themes/c src/engine src/views src/protocol src/server content assets)
for f in lobby dealt night morning day vote end lobbyOpen introManual; do frozen+=("tests/fixtures/games/$f.json"); done
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
report "$out" "net module, God, themes a and c, engine, views, protocol, server, content, assets and earlier fixtures untouched"

# 5. The shots exist.
out="$(for s in wait join join-new lobby card card-shown paper reference roster night; do
  [ -s "plans/S10/shots/player-phone-$s.png" ] || echo "plans/S10/shots/player-phone-$s.png missing"
done
for s in none lobby dealt night; do
  [ -s "plans/S10/shots/public-tv-$s.png" ] || echo "plans/S10/shots/public-tv-$s.png missing"
done)"
report "$out" "the phone and laptop shots exist"

# 6. No role name where none belongs; the shown card names only its own role; no PIN on the laptop.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S10/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const names = Object.values(JSON.parse(readFileSync("content/roles.json", "utf8"))).map((r) => r.name_fa).sort((a, b) => b.length - a.length);
const entries = JSON.parse(readFileSync(file, "utf8"));
const phone = (state) => entries.find((e) => e.view === "player" && e.size === "phone" && e.state === state);
for (const state of ["wait", "join", "join-new", "lobby", "card", "paper", "night"]) {
  const entry = phone(state);
  if (!entry || (state !== "night" && !entry.texts.length)) { console.log(`no rendered text for player-phone-${state}`); continue; }
  for (const text of entry.texts) for (const name of names) if (text.includes(name)) console.log(`player-phone-${state} shows a role name: ${text}`);
}
const found = new Set();
for (let text of phone("card-shown")?.texts ?? []) for (const name of names) if (text.includes(name)) { found.add(name); text = text.split(name).join(" "); }
if (found.size !== 1) console.log(`player-phone-card-shown names ${found.size} roles: ${[...found].join(", ")}`);
const laptop = entries.filter((e) => e.view === "public");
if (!laptop.length) console.log("no public entries");
for (const e of laptop) for (const text of e.texts) {
  for (const name of names) if (text.includes(name)) console.log(`public-${e.size}-${e.state} shows a role name: ${text}`);
  if (/[0-9\u06F0-\u06F9]{6}/.test(text)) console.log(`public-${e.size}-${e.state} shows six digits: ${text}`);
}
')"
report "$out" "no role name where none belongs; no six-digit run on the laptop"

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

[ "$fails" -eq 0 ] || { echo "FAIL: S10 checks ($fails)"; exit 1; }
echo "ok: S10 checks"
