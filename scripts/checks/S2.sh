#!/usr/bin/env bash
# S2 checks: build, e2e in Chromium and WebKit (every planned title passed in both), package rules, no sound,
# the keep-awake video, fonts, theme tokens, strings used exist, logical CSS only, and nothing changed in the
# net module, the protocol or the server outside src/server/http/.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S2: $1"; }
ok() { echo "ok: S2: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Build, and the three pages exist with lang, dir and data-theme.
if npm run --silent build >/tmp/s2-build.log 2>&1; then
  out=""
  for f in index god screen; do
    if [ ! -f "dist/$f.html" ]; then out+="dist/$f.html missing"$'\n'; continue; fi
    for a in 'lang="fa"' 'dir="rtl"' 'data-theme='; do grep -q "$a" "dist/$f.html" || out+="dist/$f.html lacks $a"$'\n'; done
  done
  report "${out%$'\n'}" "build and the three pages"
else
  tail -20 /tmp/s2-build.log; fail "npm run build"
fi

# 2. e2e in both browsers; every planned title passed in each project.
rm -f reports/e2e.xml
npm run --silent e2e -- --grep @S2 >/tmp/s2-e2e.log 2>&1 || { tail -40 /tmp/s2-e2e.log; fail "npm run e2e"; }
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
if (!existsSync("reports/e2e.xml")) { console.log("reports/e2e.xml missing"); process.exit(0); }
const xml = readFileSync("reports/e2e.xml", "utf8");
const cases = [];
for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
  const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
  for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
    const name = attrs.match(/\bname="([^"]*)"/)?.[1] ?? "";
    cases.push({ project, name: name.replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&quot;/g, "\""), passed: !/<(failure|error|skipped)\b/.test(inner) });
  }
}
const titles = [
  ["[A5] God pairs with the PIN and starts the timer; player and public agree within 300 ms", 2],
  ["[A4] player page reconnects after the test closes its socket and shows the timer again", 2],
  ["[A10] pairing link #pair= pairs and removes the code from the address bar", 2],
  ["[A10] wrong code shows the bad-code text; asking another God shows pending", 2],
  ["[UX7] a second phone asks to be God and the first allows it", 2],
  ["[A4] a refused command shows its Persian reason", 2],
  ["[UX9] Latin name Sara in a Persian sentence renders isolated in bdi data-latin=name", 2],
  ["[UX9] the address is an LTR box with Latin digits; every other number is in Persian digits", 2],
  ["[UX10] html has lang fa, dir rtl, data-theme; theme a and c change --bg", 2],
  ["[A11] keep-awake video starts on the first tap and restarts when visible", 2],
  ["[SECRECY:public] public page never shows the God code or token", 2],
  ["[SECRECY:player] player page never shows the God code or token", 2],
  ["[UX9] the code box shows Persian digits and still pairs with the Latin code", 2],
  ["[UX10] public screen text is at least 20 px at 1280x720 and the arch fills the height", 2],
  ["[UX10] theme c loads Markazi Text and theme a loads Lalezar", 2],
  ["[UX10] the God action bar stays on screen with a request card and the hint", 2],
  ["[UX9] toFaDigits, fromFaDigits and formatClock", 1],
  ["[UX14] every refusal key and unpaired status has Persian text", 1],
];
for (const [title, least] of titles) {
  const hits = cases.filter((c) => c.name.startsWith(title) && c.name.includes("@S2"));
  const bad = hits.filter((c) => !c.passed);
  const projects = new Set(hits.filter((c) => c.passed).map((c) => c.project));
  if (bad.length) console.log(`e2e not passed: ${title} (${bad.map((c) => c.project).join(", ")})`);
  else if (hits.length < least) console.log(`e2e missing: ${title} (${hits.length} of at least ${least})`);
  else if (least === 2 && !(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not run in both browsers: ${title}`);
}
')"
report "$out" "e2e titles passed in Chromium and WebKit"

# 3. Package rules.
out="$(node -e '
const fs = require("fs");
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
for (const field of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"])
  for (const [n, v] of Object.entries(pkg[field] || {})) if (!/^\d+\.\d+\.\d+$/.test(v)) console.log(`${field}.${n} is not an exact version: ${v}`);
const want = ["qrcode", "ws", "zod", "react", "react-dom"].sort().join(" ");
const have = Object.keys(pkg.dependencies || {}).sort().join(" ");
if (want !== have) console.log(`dependencies are "${have}", expected "${want}"`);
if (/nosleep/i.test(fs.readFileSync("package-lock.json", "utf8"))) console.log("nosleep found in package-lock.json");
')"
report "$out" "package.json exact versions, dependencies, no nosleep"

# 4. No sound.
out="$(grep -rnE 'AudioContext|<audio|new Audio\(' src/ 2>/dev/null | sed 's/^/sound API: /'; find src assets -type f \( -name '*.mp3' -o -name '*.wav' -o -name '*.ogg' -o -name '*.m4a' -o -name '*.aac' \) 2>/dev/null | sed 's/^/sound file: /')"
report "$out" "no sound APIs or files"

# 5. The keep-awake video.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const f = "assets/keepawake.mp4";
if (!existsSync(f)) { console.log(`${f} missing`); process.exit(0); }
const b = readFileSync(f);
if (b.length >= 20480) console.log(`${f} is ${b.length} bytes, not under 20480`);
const kinds = [];
const walk = (start, end, depth) => {
  for (let p = start; p + 8 <= end; ) {
    let size = b.readUInt32BE(p);
    const type = b.toString("latin1", p + 4, p + 8);
    let header = 8;
    if (size === 1) { size = Number(b.readBigUInt64BE(p + 8)); header = 16; }
    if (size === 0) size = end - p;
    if (size < header) break;
    if (depth === 0) kinds.push(type);
    if (["moov", "trak", "mdia"].includes(type)) walk(p + header, p + size, depth + 1);
    if (type === "hdlr") kinds.push(`hdlr:${b.toString("latin1", p + 16, p + 20)}`);
    p += size;
  }
};
walk(0, b.length, 0);
for (const need of ["ftyp", "moov", "hdlr:vide"]) if (!kinds.includes(need)) console.log(`${f} has no ${need} box`);
if (kinds.includes("hdlr:soun")) console.log(`${f} has an audio track`);
if (!kinds.includes("hdlr:vide")) console.log(`${f} has no video track`);
')"
report "$out" "assets/keepawake.mp4 is a small video-only MP4"

# 6. Fonts.
out="$(
for f in Vazirmatn Lalezar aref-ruqaa-arabic-400-normal aref-ruqaa-arabic-700-normal markazi-text-arabic-400-normal markazi-text-arabic-700-normal; do
  cmp -s "assets/fonts/$f.woff2" "docs/design/mockups/fonts/$f.woff2" || echo "assets/fonts/$f.woff2 missing or differs from the mockup copy"
done
for f in ArefRuqaa Lalezar MarkaziText Vazirmatn; do [ -f "assets/fonts/OFL-$f.txt" ] || echo "assets/fonts/OFL-$f.txt missing"; done
)"
report "$out" "fonts and licences"

# 7. Theme tokens.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const want = {
  a: { bg: "#0a0a0c", surface: "#141418", ink: "#efe6d8", muted: "#8c8478", accent: "#f0a646", "accent-2": "#7a5524", danger: "#c8323c", "night-bg": "#050506", "night-ink": "#8f877b", caution: "#d9a45c" },
  b: { bg: "#0b1533", surface: "#13245a", ink: "#f4eddc", muted: "#9aa6c6", accent: "#dcbb67", "accent-2": "#36c2b7", danger: "#d65a6c", "night-bg": "#060a18", "night-ink": "#7f8bab", caution: "#e3ad57" },
  c: { bg: "#ece2cb", surface: "#d6bd86", ink: "#1f1c17", muted: "#7c7262", accent: "#2e4a6b", "accent-2": "#d6bd86", danger: "#b3261e", "night-bg": "#14130f", "night-ink": "#8d8472", caution: "#d2aa5d" },
};
for (const [theme, tokens] of Object.entries(want)) {
  const f = `src/client/themes/${theme}/tokens.css`;
  if (!existsSync(f)) { console.log(`${f} missing`); continue; }
  const css = readFileSync(f, "utf8");
  if (!css.includes(`[data-theme=\u0027${theme}\u0027]`) && !css.includes(`[data-theme="${theme}"]`)) console.log(`${f} has no [data-theme=${theme}] block`);
  for (const [name, hex] of Object.entries(tokens)) {
    const m = css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})\\s*;`));
    if (!m) console.log(`${f}: --${name} missing`);
    else if (m[1] !== hex) console.log(`${f}: --${name} is ${m[1]}, expected ${hex}`);
  }
}
')"
report "$out" "theme tokens match the ux-spec"

# 8. Strings used exist; data-latin values.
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

# 9. Logical CSS only; no Intl digits.
out="$(
grep -rnE '(margin|padding|border)-(left|right)|(^|[[:space:];{])(left|right)[[:space:]]*:|text-align:[[:space:]]*(left|right)|float:[[:space:]]*(left|right)' --include='*.css' src/client 2>/dev/null | sed 's/^/physical CSS: /'
grep -rnE 'marginLeft|marginRight|paddingLeft|paddingRight' --include='*.tsx' src/client 2>/dev/null | sed 's/^/physical style: /'
grep -rnE 'Intl\.NumberFormat|toLocaleString' src/client 2>/dev/null | sed 's/^/locale digits: /'
)"
report "$out" "logical CSS only, no Intl digits"

# 10. Nothing changed under the net module, the protocol or the server (outside http/) since the base commit.
base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
if [ -z "$base" ]; then
  fail "plans/ACTIVE has no base commit"
else
  out="$( { git diff --name-only "$base" -- src/client/shared/net src/protocol src/server; git ls-files -o --exclude-standard -- src/client/shared/net src/protocol src/server; } | sort -u | grep -v '^src/server/http/' )"
  report "$out" "net module, protocol and server untouched"
fi

[ "$fails" -eq 0 ] || { echo "FAIL: S2 checks ($fails)"; exit 1; }
echo "ok: S2 checks"
