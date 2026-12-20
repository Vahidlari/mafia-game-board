#!/usr/bin/env bash
# S12 checks: the art tests, the built art, the review sheets with their pixel checks in Chromium and WebKit, the S10
# browser tests with the art present, and no role name where none belongs in the step's shots.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S12: $1"; }
ok() { echo "ok: S12: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

# 1. The planned tests passed (the toolchain check wrote reports/vitest.xml).
out="$(node --input-type=module -e '
import { testCases } from "./scripts/lib.mjs";
const cases = testCases().map((c) => ({ ...c, name: c.name.replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&quot;/g, "\"") }));
const titles = [
  "[UX11] the manifest maps all 14 roles, 6 cards, 3 card backs and 26 avatars to files that exist",
  "[UX11] the check fails when an id lacks a file or a manifest entry",
  "[UX11] the art folders hold only SVG files, each listed in the manifest",
  "[UX11] each SVG has the 160 × 160 viewBox, round caps and joins, stroke widths 4 to 5, and no scaling transform",
  "[UX11] no SVG holds image, text, script, style, foreignObject, title, desc, metadata, a comment, an href, url( or an address other than the SVG namespace",
  "[UX11] emblems use only currentColor and none, with at most one filled shape",
  "[UX11] card backs and avatars use only their palettes; an avatar has one full tile and at most one accent fill",
  "[UX11] each of the 10 portrait avatars is one 256 × 256 bare WebP of at most 40 KB inside a plain SVG wrapper",
  "[UX11] the portrait checker rejects a wrapper with a remote address, extra markup, metadata or the wrong size",
  "[UX11] the checker rejects a bad SVG",
  "[UX11] every avatar id fits the join schema as set:<id>",
  "[UX11] the art lookup finds every role and card through the real manifest",
  "[UX11] every file in assets/portraits is named by a role id, is a 512 × 512 WebP of at most 80 KB and holds no metadata",
  "[UX11] the portrait checker rejects a wrong name, size, format, metadata or an oversize file",
];
for (const title of titles) {
  const hits = cases.filter((c) => c.name.endsWith(title));
  if (!hits.length) console.log(`test missing: ${title}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${title}`);
}
')"
report "$out" "the fourteen art tests passed"

log="$(mktemp -t s12.XXXXXX)"
trap 'rm -f "$log"' EXIT

# 2. The build ships every file of the manifest.
npm run --silent build >"$log" 2>&1 || { tail -20 "$log"; fail "npm run build"; }
out="$(node --input-type=module -e '
import { existsSync, readdirSync, readFileSync } from "node:fs";
const files = Object.values(JSON.parse(readFileSync("assets/manifest.json", "utf8"))).flatMap((m) => Object.values(m));
if (files.length < 49) console.log(`the manifest lists ${files.length} files, 49 expected`);
const built = existsSync("dist/assets") ? readdirSync("dist/assets") : [];
for (const f of files) {
  const base = f.slice(f.lastIndexOf("/") + 1, -".svg".length);
  if (!built.some((b) => new RegExp(`^${base}-[\\w-]{8}\\.svg$`).test(b))) console.log(`dist/assets has no ${f}`);
}
')"
report "$out" "every manifest file is emitted by the build"

# 3. The review sheets, and their tint and loading checks.
rm -rf plans/S12/sheets
SHEETS_DIR=plans/S12/sheets awake node tests/assets/sheets.ts >"$log" 2>&1 || { tail -40 "$log"; fail "node tests/assets/sheets.ts"; }
out="$(for s in emblems-a emblems-b emblems-c emblems-sizes cardbacks avatars portraits app-card-back app-card-shown app-reference-roles app-picker app-lobby-tv; do
  [ -s "plans/S12/sheets/$s.png" ] || echo "plans/S12/sheets/$s.png missing"
done)"
report "$out" "the 12 review sheets exist"

# 4. The S10 browser tests with the art present. The one title about having no art cannot hold any more.
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep @S10 --grep-invert "with no art the role card shows the fallback frame" >"$log" 2>&1 || { tail -40 "$log"; fail "npm run e2e"; }
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
if (!existsSync("reports/e2e.xml")) { console.log("reports/e2e.xml missing"); process.exit(0); }
const xml = readFileSync("reports/e2e.xml", "utf8");
const passed = new Map();
let count = 0;
for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
  const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
  for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
    const name = attrs.match(/\bname="([^"]*)"/)?.[1] ?? "";
    if (/<(failure|error|skipped)\b/.test(inner)) { console.log(`e2e not passed: ${name} (${project})`); continue; }
    count++;
    passed.set(name, (passed.get(name) ?? new Set()).add(project));
  }
}
for (const [name, projects] of passed) if (!(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not run in both browsers: ${name}`);
if (count < 36) console.log(`${count} e2e cases passed, at least 36 expected`);
')"
report "$out" "the S10 browser tests passed in Chromium and WebKit"

# 5. The phone shots with the art: no role name where none belongs.
out="$(for s in card card-shown reference join-new; do
  [ -s "plans/S12/shots/player-phone-$s.png" ] || echo "plans/S12/shots/player-phone-$s.png missing"
done
node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const file = "plans/S12/shots/visible-text.json";
if (!existsSync(file)) { console.log(`${file} missing`); process.exit(0); }
const names = Object.values(JSON.parse(readFileSync("content/roles.json", "utf8"))).map((r) => r.name_fa).sort((a, b) => b.length - a.length);
const entries = JSON.parse(readFileSync(file, "utf8"));
const phone = (state) => entries.find((e) => e.view === "player" && e.size === "phone" && e.state === state);
for (const state of ["card", "join-new"]) {
  const entry = phone(state);
  if (!entry?.texts.length) { console.log(`no rendered text for player-phone-${state}`); continue; }
  for (const text of entry.texts) for (const name of names) if (text.includes(name)) console.log(`player-phone-${state} shows a role name: ${text}`);
}
const found = new Set();
for (let text of phone("card-shown")?.texts ?? []) for (const name of names) if (text.includes(name)) { found.add(name); text = text.split(name).join(" "); }
if (found.size !== 1) console.log(`player-phone-card-shown names ${found.size} roles: ${[...found].join(", ")}`);
')"
report "$out" "the phone shots name no role where none belongs"

[ "$fails" -eq 0 ] || { echo "FAIL: S12 checks ($fails)"; exit 1; }
echo "ok: S12 checks"
