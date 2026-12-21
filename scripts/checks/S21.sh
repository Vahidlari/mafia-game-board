#!/usr/bin/env bash
# S21 checks: nothing outside the owned paths changed, no Persian or outside address in the review code, the labels match
# the stages, a real `npm run review` passes, every video and still exists, the page tests pass, the page leaks no role
# name and loads only relative files, the size budget holds, the README names the command and the zip.
# Typecheck, lint and tests already ran in the toolchain check.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S21: $1"; }
ok() { echo "ok: S21: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"

# 1. Nothing outside the owned paths changed since the base commit.
frozen=(playwright.config.ts tests/e2e tests/shots tests/fixtures src assets .gitignore vite.config.ts vitest.config.ts eslint.config.js tsconfig.json package-lock.json)
while IFS= read -r f; do
  case "$f" in content/review.json) ;; *) frozen+=("$f") ;; esac
done < <(git ls-files content; git ls-files -o --exclude-standard content)
while IFS= read -r f; do
  case "$f" in scripts/review/run.mjs | scripts/review/page.mjs | scripts/checks/S21.sh) ;; *) frozen+=("$f") ;; esac
done < <(git ls-files scripts; git ls-files -o --exclude-standard scripts)
out="$( { git diff --name-only "$base" -- "${frozen[@]}"; git ls-files -o --exclude-standard -- "${frozen[@]}"; } | sort -u | sed 's/^/changed: /' )"
report "$out" "tests, shots, fixtures, src, assets, content (but review.json), scripts (but the two review files) and the configs are unchanged"
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const now = JSON.parse(readFileSync("package.json", "utf8"));
const old = JSON.parse(execFileSync("git", ["show", `${process.env.BASE}:package.json`], { encoding: "utf8" }));
if (now.scripts.review !== "node scripts/review/run.mjs") console.log("scripts.review is not node scripts/review/run.mjs");
delete now.scripts.review;
if (JSON.stringify(now) !== JSON.stringify(old)) console.log("package.json differs from the base commit apart from scripts.review");
')"
report "$out" "package.json differs only by scripts.review"

# 2. No Persian letter and no outside address in the review code.
out="$(
grep -nP '[\x{0621}-\x{064A}\x{067E}\x{0686}\x{0698}\x{06A9}\x{06AF}\x{06CC}]' scripts/review/*.mjs tests/review/*.ts playwright.review.config.ts 2>/dev/null | sed 's/^/Persian text: /'
grep -nE '(https?|wss?)://' scripts/review/*.mjs tests/review/*.ts playwright.review.config.ts 2>/dev/null | grep -vE '127\.0\.0\.1|localhost|www\.w3\.org|\$\{' | sed 's/^/address: /'
)"
report "$out" "no Persian letters and no outside address in the review code"

# 3. Labels equal the stages; every key page.mjs reads exists.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
const { STAGES } = await import("./tests/review/stages.ts");
const review = JSON.parse(readFileSync("content/review.json", "utf8"));
const have = Object.keys(review.stages ?? {});
for (const id of STAGES) if (!have.includes(id)) console.log(`content/review.json has no stage ${id}`);
for (const id of have) if (!STAGES.includes(id)) console.log(`content/review.json has an unknown stage ${id}`);
for (const [id, s] of Object.entries(review.stages ?? {})) for (const k of ["label_fa", "hint_fa"]) if (typeof s[k] !== "string" || !s[k]) console.log(`stage ${id} lacks ${k}`);
const labels = Object.values(review.stages ?? {}).map((s) => s.label_fa);
if (new Set(labels).size !== labels.length) console.log("stage labels are not unique");
const at = (key) => key.split(".").reduce((o, p) => (o && typeof o === "object" ? o[p] : undefined), review);
for (const m of readFileSync("scripts/review/page.mjs", "utf8").matchAll(/\bL\(\x27([\w.]+)\x27\)/g)) if (typeof at(m[1]) !== "string") console.log(`page.mjs reads ${m[1]}, which is not in content/review.json`);
')"
report "$out" "review.json stages equal the stage ids; every key the page reads exists"

# 4. The real run.
rm -f build/review-junit.xml
start=$SECONDS
awake npm run --silent review >/tmp/s21-review.log 2>&1 || { tail -40 /tmp/s21-review.log; fail "npm run review"; }
elapsed=$((SECONDS - start))
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
if (!existsSync("build/review-junit.xml")) { console.log("build/review-junit.xml missing"); process.exit(0); }
const xml = readFileSync("build/review-junit.xml", "utf8");
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const cases = [];
for (const [, attrs, body = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) cases.push({ name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(body) });
const tail = "from lobby to end: dealing, night, morning, turns, challenge, defense, tally, midday, lottery, last-move card @record";
for (const theme of ["b", "a"]) {
  const title = `records a full game in theme ${theme} ${tail}`;
  const hit = cases.filter((c) => c.name.includes(title));
  if (!hit.length) console.log(`not run: ${title}`);
  else if (hit.some((c) => !c.passed)) console.log(`not passed: ${title}`);
}
')"
report "$out" "both recording tests passed in the junit file"
ok "S21: npm run review took ${elapsed} s"

# 5. Every video and still of both themes.
out="$(node --input-type=module -e '
import { existsSync, openSync, readSync, closeSync, statSync } from "node:fs";
const { STAGES, SCREENS } = await import("./tests/review/stages.ts");
const head = (f, n) => { const fd = openSync(f, "r"); const b = Buffer.alloc(n); readSync(fd, b, 0, n, 0); closeSync(fd); return b.toString("hex"); };
for (const theme of ["b", "a"]) {
  for (const s of SCREENS) {
    const f = `build/review/${theme}/videos/${s}.webm`;
    if (!existsSync(f)) { console.log(`${f} missing`); continue; }
    if (statSync(f).size <= 10_000) console.log(`${f} is under 10 KB`);
    if (head(f, 4) !== "1a45dfa3") console.log(`${f} is not a WebM file`);
    for (const [i, id] of STAGES.entries()) {
      const j = `build/review/${theme}/stills/${String(i + 1).padStart(2, "0")}-${id}-${s}.jpg`;
      if (!existsSync(j)) console.log(`${j} missing`);
      else if (head(j, 3) !== "ffd8ff") console.log(`${j} is not a JPEG`);
    }
  }
}
for (const f of ["build/review/index.html", "build/review/fonts/Vazirmatn.woff2", "build/review/fonts/OFL-Vazirmatn.txt"]) if (!existsSync(f)) console.log(`${f} missing`);
')"
report "$out" "four WebM clips and a JPEG still per stage and screen in each theme; the page and the font are there"

# 6. Page tests, in their own junit file.
REVIEW_JUNIT=build/review-page-junit.xml awake npx playwright test -c playwright.review.config.ts --grep @page >/tmp/s21-page.log 2>&1 || { tail -40 /tmp/s21-page.log; fail "page tests"; }
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
if (!existsSync("build/review-page-junit.xml")) { console.log("build/review-page-junit.xml missing"); process.exit(0); }
const xml = readFileSync("build/review-page-junit.xml", "utf8");
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const cases = [];
for (const [, attrs, body = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) cases.push({ name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(body) });
const titles = [
  "the review page opens from disk with nothing loaded from outside its folder and every clip plays @page",
  "a tick and a note survive a reload and the export lists them by theme and stage in Persian @page",
  "\"play from here\" moves every clip of the theme to that stage @page",
];
for (const title of titles) {
  const hit = cases.filter((c) => c.name.includes(title));
  if (!hit.length) console.log(`not run: ${title}`);
  else if (hit.some((c) => !c.passed)) console.log(`not passed: ${title}`);
}
')"
report "$out" "page tests 3 to 5 passed"

# 7. The page holds no role name, and its links are relative and exist.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const html = readFileSync("build/review/index.html", "utf8");
const roles = JSON.parse(readFileSync("content/roles.json", "utf8"));
for (const [id, r] of Object.entries(roles)) if (html.includes(r.name_fa)) console.log(`index.html holds the role name of ${id}`);
let n = 0;
for (const m of html.matchAll(/\b(?:src|href)="([^"]*)"/g)) {
  n++;
  if (/^[a-z][a-z0-9+.-]*:/i.test(m[1]) || m[1].startsWith("/") || m[1].startsWith("//")) console.log(`not relative: ${m[1]}`);
  else if (!existsSync(`build/review/${m[1]}`)) console.log(`missing: ${m[1]}`);
}
for (const m of html.matchAll(/url\("([^"]*)"\)/g)) if (!existsSync(`build/review/${m[1]}`)) console.log(`missing: ${m[1]}`);
if (n < 100) console.log(`only ${n} src and href values`);
')"
report "$out" "index.html holds no role name; every src and href is relative and exists"

# 8. Budget (decision 6) and the zip.
out="$(
for t in b a; do
  size=$(du -sk "build/review/$t" | cut -f1)
  [ "$size" -le 102400 ] || echo "build/review/$t is $((size / 1024)) MB, over 100 MB"
done
zsize=$(( $(stat -f %z build/mafia-review.zip 2>/dev/null || stat -c %s build/mafia-review.zip) / 1048576 ))
[ "$zsize" -le 200 ] || echo "build/mafia-review.zip is ${zsize} MB, over 200 MB"
listing="$(unzip -Z1 build/mafia-review.zip 2>/dev/null)"
for want in review/index.html review/b/ review/a/; do echo "$listing" | grep -qx "$want" || echo "zip lacks $want"; done
)"
report "$out" "each theme folder is within 100 MB, the zip within 200 MB and it lists index.html, b/ and a/"
for t in b a; do echo "ok: S21: theme $t folder $(du -sk "build/review/$t" | cut -f1) KB"; done
echo "ok: S21: zip $(( $(stat -f %z build/mafia-review.zip 2>/dev/null || stat -c %s build/mafia-review.zip) / 1024 )) KB; run time ${elapsed} s"

# 9. README.
out=""
grep -q 'npm run review' README.md || out="README.md does not mention npm run review"
grep -q 'build/mafia-review.zip' README.md || out="${out:+$out
}README.md does not mention build/mafia-review.zip"
report "$out" "README names the command and the zip"

[ "$fails" -eq 0 ] || exit 1
