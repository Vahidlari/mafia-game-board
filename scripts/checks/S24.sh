#!/usr/bin/env bash
# S24 checks: build and e2e in Chromium and WebKit (titles 5-13, then the earlier card, emblem, role-card secrecy and
# motion cases), vitest titles 1-4 and every base vitest title, the portrait assets and the built files, fa.json and
# no added Persian, earlier tests kept, owned paths, the shots, layout, contrast, the DOM markers, the source rules and
# the ux-spec diff. Titles are read from plans/S24/plan.md, so this file holds no Persian text. Every node block ends
# with a crash guard, so a crash cannot read as ok.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S24: $1"; }
ok() { echo "ok: S24: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"
shots=plans/S24/shots

# The planned test titles, numbered as in the plan's "Tests first" section; {a|b|c} expands to the three themes.
titles_js='
import { readFileSync } from "node:fs";
export function planTitles() {
  const whole = readFileSync("plans/S24/plan.md", "utf8");
  const from = whole.indexOf("## Tests first");
  const plan = whole.slice(from, whole.indexOf("\n## ", from + 5));
  const out = {};
  for (const m of plan.matchAll(/^(\d+)\. `(.+?)`(?: \(\u00d73\))?$/gm)) {
    const n = Number(m[1]);
    if (n < 1 || n > 13) continue;
    out[n] = m[2].includes("{a|b|c}") ? ["a", "b", "c"].map((t) => m[2].replace("{a|b|c}", t)) : [m[2]];
  }
  return out;
}
export const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
export function junit(file) {
  const xml = readFileSync(file, "utf8");
  const cases = [];
  for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
    const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
    for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
      cases.push({ file, project, name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(inner) });
    }
  }
  return cases;
}
'
mkdir -p reports
printf '%s\n' "$titles_js" >reports/s24-titles.mjs

# 1. Build; e2e @S24, then the earlier card, emblem, secrecy and motion cases, in both browsers.
npm run --silent build >/tmp/s24-build.log 2>&1 || { tail -20 /tmp/s24-build.log; fail "npm run build"; }
rm -f reports/e2e.xml reports/e2e-s24-a.xml
awake npm run --silent e2e -- --grep "@S24" >/tmp/s24-e2e.log 2>&1 || { tail -40 /tmp/s24-e2e.log; fail "npm run e2e (S24)"; }
[ -f reports/e2e.xml ] && cp reports/e2e.xml reports/e2e-s24-a.xml
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep "\[SECRECY:player\]|\[UX4\]|\[UX11\]|phones animate only the role card" >/tmp/s24-e2e2.log 2>&1 || { tail -40 /tmp/s24-e2e2.log; fail "npm run e2e (earlier card, emblem, secrecy and motion cases)"; }
out="$(node --input-type=module -e '
import { existsSync } from "node:fs";
import { planTitles, junit } from "./reports/s24-titles.mjs";
const cases = [];
for (const file of ["reports/e2e-s24-a.xml", "reports/e2e.xml"]) {
  if (!existsSync(file)) { console.log(`${file} missing`); continue; }
  cases.push(...junit(file));
}
const all = planTitles();
const both = (hits, what) => {
  const bad = hits.filter((c) => !c.passed);
  const projects = new Set(hits.filter((c) => c.passed).map((c) => c.project));
  if (!hits.length) console.log(`e2e did not run: ${what}`);
  else if (bad.length) console.log(`e2e not passed: ${what} (${bad.map((c) => c.project).join(", ")})`);
  else if (!(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not run and passed in both browsers: ${what}`);
};
let expanded = 0;
for (let n = 5; n <= 13; n++) {
  const titles = all[n] ?? [];
  if (!titles.length) console.log(`plan title ${n} not found`);
  for (const title of titles) { expanded++; both(cases.filter((c) => c.file === "reports/e2e-s24-a.xml" && c.name.includes(title) && c.name.includes("@S24")), title.slice(0, 100)); }
}
if (expanded !== 21) console.log(`expected 21 expanded e2e titles, found ${expanded}`);
const earlier = cases.filter((c) => c.file === "reports/e2e.xml");
both(earlier.filter((c) => c.name.includes("[UX4] the card shows the own role only while held") && c.name.includes("@S10")), "the S10 card case");
both(earlier.filter((c) => c.name.includes("[UX11] with art the role card shows") && c.name.includes("@S13")), "the S13 emblem case");
both(earlier.filter((c) => c.name.includes("[SECRECY:player]") && c.name.includes("role card") && c.name.includes("@S18")), "the S18 role-card secrecy case");
const motion = earlier.filter((c) => c.name.includes("phones animate only the role card"));
if (motion.length < 6) console.log(`expected the three "phones animate only" cases in both browsers, found ${motion.length}`);
both(motion, "phones animate only the role card");
for (const c of cases) if (!c.passed) console.log(`e2e not passed: ${c.name.slice(0, 100)} (${c.project})`);
' 2>&1)" || fail "check crashed"
report "$out" "e2e titles 5-13 passed in Chromium and WebKit in every theme; the S10 card, S13 emblem, S18 role-card secrecy and motion cases passed"

# 2. reports/vitest.xml holds titles 1-4, all passed, and every vitest title of the base commit, all passed.
out="$(BASE="$base" node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { planTitles, decode } from "./reports/s24-titles.mjs";
if (!existsSync("reports/vitest.xml")) { console.log("reports/vitest.xml missing (run npm test)"); process.exit(0); }
const xml = readFileSync("reports/vitest.xml", "utf8");
const cases = [];
for (const [, attrs, body = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
  cases.push({ name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(body) });
}
const need = (t) => {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t.slice(0, 100)}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t.slice(0, 100)}`);
};
const all = planTitles();
for (let n = 1; n <= 4; n++) { const t = all[n]?.[0]; if (!t) console.log(`plan title ${n} not found`); else need(t); }
const files = execFileSync("git", ["ls-tree", "-r", "--name-only", process.env.BASE, "tests/"], { encoding: "utf8" }).split("\n").filter((f) => f.endsWith(".test.ts") && !f.startsWith("tests/helpers/lint-fixtures/"));
const lit = /\btest(?:\.\w+)?\(\s*(\x27(?:[^\x27\\]|\\.)*\x27|"(?:[^"\\]|\\.)*")\s*,/g;
let n = 0;
for (const f of files) {
  const src = execFileSync("git", ["show", `${process.env.BASE}:${f}`], { encoding: "utf8" });
  for (const m of src.matchAll(lit)) { n++; need(m[1].slice(1, -1).replace(/\\(.)/g, "$1")); }
}
if (n < 300) console.log(`only ${n} vitest titles found at the base commit`);
' 2>&1)" || fail "check crashed"
report "$out" "vitest titles 1-4 and every vitest title of the base commit passed"

# 3. Assets: the 14 portraits are tracked or new, nothing of the raw folder is, the build holds exactly 14 .webp files
# and none is inlined into a script or a style.
out="$(node --input-type=module -e '
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { ROLE_IDS } from "./src/engine/ids.ts";
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).split("\n").filter(Boolean);
const listed = [...new Set([...git("ls-files", "assets/portraits"), ...git("ls-files", "-o", "--exclude-standard", "assets/portraits")])].sort();
const want = ROLE_IDS.map((id) => `assets/portraits/${id}.webp`).sort();
if (JSON.stringify(listed) !== JSON.stringify(want)) console.log(`assets/portraits files: ${listed.join(", ")}`);
if (git("ls-files", "assets/gemeni-generated").length) console.log("assets/gemeni-generated is tracked");
if (git("ls-files", "-o", "--exclude-standard", "assets/gemeni-generated").length) console.log("assets/gemeni-generated is not excluded from git");
const built = readdirSync("dist/assets");
const webp = built.filter((f) => f.endsWith(".webp"));
if (webp.length !== 14) console.log(`dist/assets holds ${webp.length} .webp files`);
for (const id of ROLE_IDS) if (webp.filter((f) => f.startsWith(`${id}-`)).length !== 1) console.log(`dist/assets has not exactly one ${id}-*.webp`);
for (const f of built.filter((x) => /\.(js|css)$/.test(x))) if (readFileSync(`dist/assets/${f}`, "utf8").includes("data:image/webp")) console.log(`dist/assets/${f} inlines a webp`);
' 2>&1)" || fail "check crashed"
report "$out" "14 portraits, the raw folder untracked, 14 built .webp files, none inlined"

# 4. fa.json is byte-identical to the base; no Persian was added outside fa.json; data-latin is name or address.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
const walk = (d) => readdirSync(d).flatMap((n) => { const f = path.join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
const old = execFileSync("git", ["show", `${process.env.BASE}:src/client/fa.json`], { encoding: "utf8" });
if (old !== readFileSync("src/client/fa.json", "utf8")) console.log("src/client/fa.json changed");
for (const f of walk("src/client").filter((x) => /\.(tsx?|html)$/.test(x))) {
  for (const m of readFileSync(f, "utf8").matchAll(/data-latin=["{]*["\x27]?([\w-]+)/g)) if (!["name", "address"].includes(m[1])) console.log(`${f}: data-latin="${m[1]}" is neither name nor address`);
}
const roots = ["src", "tests", "scripts", "assets/manifest.json"];
const diff = execFileSync("git", ["diff", "-U0", process.env.BASE, "--", ...roots], { encoding: "utf8" });
let file = "";
for (const line of diff.split("\n")) {
  const h = line.match(/^\+\+\+ b\/(.+)$/); if (h) { file = h[1]; continue; }
  if (line.startsWith("+") && !line.startsWith("+++") && !file.endsWith("fa.json") && /[\u0600-\u06ff]/.test(line)) console.log(`${file}: Persian text added outside fa.json`);
}
for (const f of execFileSync("git", ["ls-files", "-o", "--exclude-standard", "--", ...roots], { encoding: "utf8" }).split("\n").filter(Boolean)) {
  if (/\.(tsx?|css|json|sh|mjs)$/.test(f) && /[\u0600-\u06ff]/.test(readFileSync(f, "utf8"))) console.log(`${f}: Persian text in a new file`);
}
' 2>&1)" || fail "check crashed"
report "$out" "fa.json is byte-identical; no Persian added outside fa.json; data-latin is name or address"

# 5. Every e2e title at the base is still there; no earlier e2e or vitest file changed but art.test.ts, and in it only
# the key-list line (added tests excluded).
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
const earlier = execFileSync("git", ["ls-tree", "-r", "--name-only", process.env.BASE, "tests/"], { encoding: "utf8" }).split("\n").filter((f) => /^tests\/e2e\//.test(f) || f.endsWith(".test.ts"));
const changed = execFileSync("git", ["diff", "--name-only", process.env.BASE, "--", ...earlier], { encoding: "utf8" }).split("\n").filter(Boolean);
for (const f of changed) {
  if (f !== "tests/assets/art.test.ts") { console.log(`earlier test file changed: ${f}`); continue; }
  const removed = execFileSync("git", ["diff", "-U0", process.env.BASE, "--", f], { encoding: "utf8" }).split("\n").filter((l) => l.startsWith("-") && !l.startsWith("---"));
  const want = ["-  expect(Object.keys(m).sort()).toEqual([\x27avatars\x27, \x27cardbacks\x27, \x27cards\x27, \x27roles\x27]);"];
  if (JSON.stringify(removed) !== JSON.stringify(want)) console.log(`${f}: earlier lines changed beyond the key list: ${removed.join(" | ").slice(0, 160)}`);
  const added = execFileSync("git", ["diff", "-U0", process.env.BASE, "--", f], { encoding: "utf8" }).split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++") && /\btoEqual\(\[.avatars.,/.test(l));
  if (!added.some((l) => l.includes("\x27portraits\x27"))) console.log(`${f}: the key list does not gain portraits`);
}
' 2>&1)" || fail "check crashed"
report "$out" "every earlier e2e title is still there; the only earlier test line changed is the art.test.ts key list"

# 6. Owned paths: nothing changed outside plans/ACTIVE's list (and this step's own files).
owned=()
while IFS= read -r p; do [ -n "$p" ] && owned+=("$p"); done < <(tail -n +3 plans/ACTIVE)
out=""
while IFS= read -r f; do
  allowed=0
  for p in "${owned[@]}"; do case "$f" in "$p"*) allowed=1 ;; esac; done
  case "$f" in plans/S24/*|scripts/checks/S24.sh|plans/ACTIVE|reports/*) allowed=1 ;; esac
  [ "$allowed" -eq 1 ] || out="${out:+$out$'\n'}changed outside the owned paths: $f"
done < <( { git diff --name-only "$base"; git ls-files -o --exclude-standard; } | sort -u )
report "$out" "only owned paths changed"

# 7. The 18 shots exist for B, -a and -c, and so do the six base images.
out="$(for t in "" -a -c; do
  for s in player-phone-portrait player-phone-portrait-small player-phone-portrait-avatars player-phone-portrait-fallback god-phone-show-role-portrait god-phone-show-role-portrait-night; do
    [ -s "$shots/$s$t.png" ] || echo "$shots/$s$t.png missing"
  done
done
for b in god-phone god-tv player-phone player-tv public-phone public-tv; do [ -s "$shots/$b.png" ] || echo "$shots/$b.png missing"; done)"
report "$out" "the 18 S24 shots and the six base images exist"

# 8. layout-s24.json: every S24 phone state: no text under 15 px in the card or the sheet, no face child outside the
# face, no sideways scroll, the viewport as named, and a square frame that is the same size with and without the image (tall phones: more than 150 px).
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const f = "plans/S24/shots/layout-s24.json";
if (!existsSync(f)) { console.log(`${f} missing`); process.exit(0); }
const rows = JSON.parse(readFileSync(f, "utf8"));
const get = (n) => rows.find((x) => x.name === n);
for (const t of ["", "-a", "-c"]) {
  for (const [s, w, h] of [["player-phone-portrait", 390, 844], ["player-phone-portrait-small", 360, 640], ["player-phone-portrait-avatars", 390, 844], ["player-phone-portrait-fallback", 390, 844], ["god-phone-show-role-portrait", 390, 844], ["god-phone-show-role-portrait-night", 390, 844]]) {
    const e = get(`${s}${t}`);
    if (!e) { console.log(`no layout for ${s}${t}`); continue; }
    if (e.viewport.width !== w || e.viewport.height !== h) console.log(`${e.name} was measured at ${e.viewport.width}x${e.viewport.height}, not ${w}x${h}`);
    for (const x of e.small) console.log(`${e.name}: text under 15 px: ${x}`);
    for (const x of e.faceOut) console.log(`${e.name}: a face child outside the face: ${x}`);
    if (e.scrollX) console.log(`${e.name}: sideways scroll`);
    if (!e.frame || e.frame[0] !== e.frame[1] || e.frame[0] < 100) console.log(`${e.name}: the frame is ${JSON.stringify(e.frame)}`);
  }
  const tall = get(`player-phone-portrait${t}`)?.frame;
  if (tall && tall[0] <= 150) console.log(`theme ${t || "b"}: the portrait is ${tall[0]} px on a 390x844 phone, no bigger than at 360x640`);
  const small = get(`player-phone-portrait-small${t}`)?.frame;
  if (small && small[0] !== (t === "" ? 140 : 150)) console.log(`theme ${t || "b"}: the portrait is ${small[0]} px at 360x640`);
  const a = get(`player-phone-portrait${t}`)?.frame;
  const b = get(`player-phone-portrait-fallback${t}`)?.frame;
  if (a && b && (a[0] !== b[0] || a[1] !== b[1])) console.log(`theme ${t || "b"}: the frame is ${a} with the image and ${b} without`);
}
' 2>&1)" || fail "check crashed"
report "$out" "S24 phone states: text 15 px or more, nothing outside the face, no sideways scroll, square frame of one size"

# 9. Contrast: every S24 shot of every theme has no entry below 4.5:1 (strict, no allowlist).
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const dir = "plans/S24/shots";
const measured = new Map();
for (const f of ["contrast-a.json", "contrast-b.json", "contrast-c.json"]) {
  if (!existsSync(`${dir}/${f}`)) { console.log(`${dir}/${f} missing`); continue; }
  for (const e of JSON.parse(readFileSync(`${dir}/${f}`, "utf8"))) measured.set(e.name, e);
}
for (const t of ["", "-a", "-c"]) for (const s of ["player-phone-portrait", "player-phone-portrait-small", "player-phone-portrait-avatars", "player-phone-portrait-fallback", "god-phone-show-role-portrait", "god-phone-show-role-portrait-night"]) {
  const e = measured.get(`${s}${t}`);
  if (!e) { console.log(`no contrast measure for ${s}${t}`); continue; }
  if (e.checked < 5) console.log(`${s}${t}: only ${e.checked} texts measured`);
  for (const l of e.low) console.log(`${s}${t}: ${l.ratio}:1 for ${l.color} on ${l.background} (${l.text})`);
}
' 2>&1)" || fail "check crashed"
report "$out" "every S24 shot in every theme is at least 4.5:1"

# 10. dom-s24.json: ready states hold one img of 512 px in the frame with empty alt and one visible emblem seal; the
# fallback holds no img and one emblem fill; God at night dims the portrait to 0.7 at most.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const f = "plans/S24/shots/dom-s24.json";
if (!existsSync(f)) { console.log(`${f} missing`); process.exit(0); }
const rows = JSON.parse(readFileSync(f, "utf8"));
for (const t of ["", "-a", "-c"]) {
  for (const s of ["player-phone-portrait", "player-phone-portrait-small", "player-phone-portrait-avatars", "god-phone-show-role-portrait", "god-phone-show-role-portrait-night"]) {
    const e = rows.find((x) => x.name === `${s}${t}`);
    if (!e) { console.log(`no DOM entry for ${s}${t}`); continue; }
    if (e.kind !== "ready" || e.img !== 1 || e.naturalWidth !== 512 || e.alt !== "" || e.mask !== 1 || e.fallback !== 0) console.log(`${e.name}: ${JSON.stringify({ kind: e.kind, img: e.img, w: e.naturalWidth, alt: e.alt, mask: e.mask, fallback: e.fallback })}`);
    // The image window is square (no cropped caption) and no smaller than 100 px.
    if (!e.imgBox || Math.abs(e.imgBox[0] - e.imgBox[1]) > 1 || e.imgBox[0] < 100) console.log(`${e.name}: the image window is ${JSON.stringify(e.imgBox)}`);
    if (e.frame && e.imgBox && e.imgBox[0] > e.frame[0]) console.log(`${e.name}: the image window is wider than its frame`);
    if (s.endsWith("night") && !(e.opacity <= 0.7)) console.log(`${e.name}: opacity ${e.opacity}, expected 0.7 at most`);
    if (!s.endsWith("night") && e.opacity !== 1) console.log(`${e.name}: opacity ${e.opacity} by day`);
  }
  const fb = rows.find((x) => x.name === `player-phone-portrait-fallback${t}`);
  if (!fb) console.log(`no DOM entry for player-phone-portrait-fallback${t}`);
  else if (fb.kind !== "fallback" || fb.img !== 0 || fb.fallback !== 1 || fb.mask !== 0) console.log(`${fb.name}: ${JSON.stringify({ kind: fb.kind, img: fb.img, fallback: fb.fallback, mask: fb.mask })} (the emblem must show once: in the frame, with the seal left out)`);
}
' 2>&1)" || fail "check crashed"
report "$out" "ready states hold one 512 px img with empty alt and one seal; the fallback holds no img; night dims the portrait"

# 11. Source rules.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
const walk = (d) => readdirSync(d).flatMap((n) => { const f = path.join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
const files = walk("src/client").filter((f) => /\.(tsx?|css|html)$/.test(f));
const allowed = ["src/client/shared/art.ts", "src/client/shared/ui/RolePortrait.tsx", "src/client/shared/ui/usePortrait.ts", "src/client/shared/ui/portrait.css", "src/client/themes/a/player/RoleCard.tsx", "src/client/themes/b/player/RoleCard.tsx", "src/client/themes/c/player/RoleCard.tsx", "src/client/god/ShowRole.tsx"];
for (const f of files) {
  const s = readFileSync(f, "utf8");
  if (/RolePortrait|usePortrait|\x27portraits\x27|role-portrait/.test(s) && !allowed.includes(f) && !/\.css$/.test(f)) console.log(`${f}: uses the portrait code but is not on the list`);
  if (/RolePortrait|usePortrait|\x27portraits\x27/.test(s) && (/\/public\//.test(f) || /themes\/recap\//.test(f))) console.log(`${f}: a public or recap file uses the portrait`);
  if (/\.css$/.test(f) && /role-portrait/.test(s) && (/\/public\//.test(f) || /themes\/recap\//.test(f))) console.log(`${f}: a public or recap style file names the portrait`);
}
const imageAt = (f) => { try { return /new Image\(/.test(execFileSync("git", ["show", `${process.env.BASE}:${f}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); } catch { return false; } };
for (const f of files.filter((x) => /\.tsx?$/.test(x))) if (/new Image\(/.test(readFileSync(f, "utf8")) && f !== "src/client/shared/ui/usePortrait.ts" && !imageAt(f)) console.log(`${f}: new Image( was added`);
for (const f of [...files, "index.html", ...walk(".").filter(() => false)]) if (existsSync(f) && /rel=.(preload|prefetch)|link rel=.preload/.test(readFileSync(f, "utf8"))) console.log(`${f}: preload or prefetch`);
const changed = execFileSync("git", ["diff", "--name-only", process.env.BASE, "--", "src/client"], { encoding: "utf8" }).split("\n").filter((f) => f && existsSync(f));
const added = execFileSync("git", ["ls-files", "-o", "--exclude-standard", "src/client"], { encoding: "utf8" }).split("\n").filter(Boolean);
const secs = (v) => (v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000);
for (const f of [...changed, ...added]) {
  const text = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  if (/\.tsx?$/.test(f)) {
    if (/Intl\.|toLocaleString/.test(text)) console.log(`${f}: locale API`);
    if (/(^|[^A-Za-z0-9_])(confirm|alert)\(/m.test(text)) console.log(`${f}: browser dialog`);
  }
  if (f.endsWith(".css") && added.includes(f)) {
    if (/\binfinite\b/.test(text)) console.log(`${f}: infinite`);
    if (/(^|[;\s{])(margin|padding|border)-(left|right)|(^|[\s;{])(left|right)\s*:|text-align:\s*(left|right)|float:\s*(left|right)/.test(text)) console.log(`${f}: a physical CSS property`);
    for (const m of text.matchAll(/(?:^|[;\s{])(animation|transition)(?:-duration)?\s*:\s*([^;}]+)/g)) if (!/^none$/.test(m[2].trim())) console.log(`${f}: ${m[1]}: ${m[2].trim()}`);
  }
}
const diff = execFileSync("git", ["diff", "-U0", process.env.BASE, "--", "src/client"], { encoding: "utf8" });
let file = ""; let rule = "";
const scan = (name, line) => {
  if (!name.endsWith(".css")) return;
  const t = line;
  if (/(^|[\s;{])(margin|padding|border)-(left|right)|(^|[\s;{])(left|right)\s*:|text-align:\s*(left|right)|float:\s*(left|right)/.test(t)) console.log(`${name}: a physical CSS property: ${t.trim()}`);
  if (/(^|[\s;{])transition\s*:/.test(t) && !/transition:\s*none/.test(t)) console.log(`${name}: a transition was added: ${t.trim()}`);
  if (/\binfinite\b/.test(t)) console.log(`${name}: infinite: ${t.trim()}`);
  if (/\{\s*$/.test(t) || /,\s*$/.test(t)) rule += t;
  if (/(^|[\s;{])(color|background(-color)?|border(-color)?|box-shadow|filter|opacity)\s*:/.test(t) && /data-theme=.c.|data-layout=.c.|role-portrait--c|c-side|c-card/.test(rule) && !/html:not\(\[data-night\]\)|html\[data-night\]/.test(rule)) console.log(`${name}: a theme-C colour rule not scoped with html:not([data-night]): ${rule.trim().slice(0, 90)}`);
  if (/\}\s*$/.test(t)) rule = "";
};
for (const line of diff.split("\n")) {
  const h = line.match(/^\+\+\+ b\/(.+)$/); if (h) { file = h[1]; rule = ""; continue; }
  if (line.startsWith("+") && !line.startsWith("+++")) scan(file, line.slice(1));
}
for (const f of added.filter((x) => x.endsWith(".css"))) { rule = ""; for (const l of readFileSync(f, "utf8").split("\n")) scan(f, l); }
' 2>&1)" || fail "check crashed"
report "$out" "the portrait code is only on the allowed files and never in a public or recap file; no preload; CSS has no loop, no added transition, logical properties only, theme C scoped; no locale API or dialog"

# 12. The ux-spec diff stays inside UX9, UX11 and the Artwork brief, and removes nothing.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const diff = execFileSync("git", ["diff", "-U0", process.env.BASE, "--", "docs/design/ux-spec.md"], { encoding: "utf8" });
const now = readFileSync("docs/design/ux-spec.md", "utf8").split("\n");
const ok = [/^## Artwork brief/, /^### UX9 /, /^### UX11 /];
const heading = (line) => { for (let i = line - 1; i >= 0; i--) if (/^#{2,3} /.test(now[i])) return now[i]; return ""; };
let n = 0;
for (const l of diff.split("\n")) {
  if (l.startsWith("-") && !l.startsWith("---")) console.log(`ux-spec.md: a line was removed: ${l.slice(0, 80)}`);
  const m = l.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/);
  if (!m) continue;
  n++;
  const from = Number(m[1]); const len = m[2] === undefined ? 1 : Number(m[2]);
  for (let i = from; i < from + len; i++) if (!ok.some((r) => r.test(heading(i)))) console.log(`ux-spec.md: line ${i} is under "${heading(i)}"`);
}
if (!n) console.log("ux-spec.md has no change");
' 2>&1)" || fail "check crashed"
report "$out" "the ux-spec.md diff is additions inside UX9, UX11 and the Artwork brief only"

[ "$fails" -eq 0 ] || { echo "FAIL: S24 checks ($fails)"; exit 1; }
echo "ok: S24 checks"
