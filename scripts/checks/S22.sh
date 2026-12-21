#!/usr/bin/env bash
# S22 checks: challenges at any time in the speaking stage, one per player per round. Every planned vitest title
# passed; build and e2e (@S13, @S14, @S15, @S22) in Chromium and WebKit; the replaced titles are gone; only the two
# approved existing test files changed; the engine keeps its events, commands and keys; the view types gain only
# `day.waiting`; the client change stays in the two laptop day screens; the R26 text says the new rule; the S22
# laptop day shots of both themes keep the roster on screen. Typecheck,
# lint and vitest already ran in the toolchain check.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S22: $1"; }
ok() { echo "ok: S22: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }
# WebKit needs the display awake.
awake() { if command -v caffeinate >/dev/null 2>&1; then caffeinate -d -i -u "$@"; else "$@"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"

# 1. Every planned vitest title is a passed testcase.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
if (!existsSync("reports/vitest.xml")) { console.log("reports/vitest.xml missing"); process.exit(0); }
const xml = readFileSync("reports/vitest.xml", "utf8");
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const cases = [];
for (const [, attrs, body = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
  const name = decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? "");
  cases.push({ name, passed: !/<(failure|error|skipped)\b/.test(body) });
}
const titles = [
  "[R26] before the first speaker: God starts P\x27s challenge; it runs alone and when it ends no timer runs",
  "[R26] between two turns: after S\x27s turn ended (with a challenge in it), Q and S himself may each start one; each runs alone and nothing resumes",
  "[R26] during a turn: S\x27s running or God-paused long turn waits in the challenge and resumes from the same remaining time",
  "[R26] after the last turn: two players who have not taken a challenge may each take one before the vote opens",
  "[R26] P took a challenge before the first speaker: a second one in S\x27s turn is refused (challengeTaken)",
  "[R26] S is speaking his own long turn: his challenge is refused (isSpeaker), also while a challenge holds his turn",
  "[R26] a silenced player is refused before the first speaker and between turns (silencedToday)",
  "[R26] no challenge in the accusation vote, in defense or in the elimination vote",
  "[R26] after one challenge was started in S\x27s turn, God may start a second for another player in the same turn",
  "[R26] a challenge started while another runs ends it; S\x27s waiting long turn resumes after the new one from its remaining time",
  "[SECRECY:player] a challenge before the first speaker: the challenged phone gets the challenge timer, no speaker, and no role but its own nor a secret key; other phones get no timer",
  "[SECRECY:public] a challenge before the first speaker: the public view has the timer and challenged, no speaker, no waiting, no role nor secret key",
  "[R26] public view: during S\x27s turn the challenge names S as waiting; between turns and before the first speaker it has none",
  "[R26] after the speaker leaves the table a challenge can still start; a player who left takes none",
];
// A testcase name is the title, possibly after its describe blocks ("<describe> > <title>").
for (const t of titles) {
  const hits = cases.filter((c) => c.name.startsWith(t) || c.name.includes(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t}`);
}
')"
report "$out" "every planned S22 vitest title passed"

# 2. Build and e2e in both browsers, one run (sequential, as S13).
npm run --silent build >/tmp/s22-build.log 2>&1 || { tail -20 /tmp/s22-build.log; fail "npm run build"; }
rm -f reports/e2e.xml
awake npm run --silent e2e -- --grep "@S13|@S14|@S15|@S22" >/tmp/s22-e2e.log 2>&1 || { tail -40 /tmp/s22-e2e.log; fail "npm run e2e"; }
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
if (!existsSync("reports/e2e.xml")) { console.log("reports/e2e.xml missing"); process.exit(0); }
const xml = readFileSync("reports/e2e.xml", "utf8");
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const cases = [];
for (const [, head, body] of xml.matchAll(/<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g)) {
  const project = head.match(/hostname="([^"]*)"/)?.[1] ?? "";
  for (const [, attrs, inner = ""] of body.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
    const name = decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? "");
    cases.push({ project, name, passed: !/<(failure|error|skipped)\b/.test(inner) });
  }
}
const titles = [
  "[R26] theme B: before the first speaker God taps P\x27s challenge; P\x27s phone and the laptop show the ring with P\x27s name and the «چالش» panel without «توی نوبت»; between two turns the same; when it ends nothing resumes",
  "[R26] theme A: the same, in theme A",
  "[R26] a challenge pauses the long turn and it resumes with the same remaining time on screen; the icons then give the challenge-taken, is-speaker and silenced reasons and send nothing, and C\x27s icon is enabled",
];
for (const t of titles) {
  const hits = cases.filter((c) => (c.name.startsWith(t) || c.name.includes(` › ${t}`) || c.name.includes(` > ${t}`)) && c.name.includes("@S22"));
  const bad = hits.filter((c) => !c.passed);
  const projects = new Set(hits.filter((c) => c.passed).map((c) => c.project));
  if (bad.length) console.log(`e2e not passed: ${t} (${bad.map((c) => c.project).join(", ")})`);
  else if (!(projects.has("chromium") && projects.has("webkit"))) console.log(`e2e not passed in both browsers: ${t}`);
}
// Every earlier-step case that ran must pass (the replaced S13 title no longer exists).
for (const c of cases) {
  if (/@S1[345]\b/.test(c.name) && !c.passed) console.log(`e2e not passed: ${c.name} (${c.project})`);
}
if (!cases.some((c) => /@S13\b/.test(c.name))) console.log("no @S13 case ran");
if (!cases.some((c) => /@S14\b/.test(c.name))) console.log("no @S14 case ran");
if (!cases.some((c) => /@S15\b/.test(c.name))) console.log("no @S15 case ran");
// 3. Replaced titles gone, from both reports.
const gone = ["S granted a challenge to P", "a speaker who left the table grants no challenge", "speaker-granted"];
const vitest = existsSync("reports/vitest.xml") ? readFileSync("reports/vitest.xml", "utf8") : "";
const vnames = [...vitest.matchAll(/<testcase\b[^>]*?\bname="([^"]*)"/g)].map((m) => decode(m[1]));
for (const g of gone) {
  for (const n of vnames) if (n.includes(g)) console.log(`replaced vitest title still present: ${n}`);
  for (const c of cases) if (c.name.includes(g)) console.log(`replaced e2e title still present: ${c.name} (${c.project})`);
}
')"
report "$out" "e2e titles passed in Chromium and WebKit; earlier day cases pass; replaced titles gone"

# 4. Existing test files untouched, except the two the plan changes.
out="$(
  files="$(git ls-tree -r --name-only "$base" -- tests/engine tests/views tests/protocol tests/e2e tests/fixtures 2>/dev/null)"
  [ -n "$files" ] || echo "no test files at the base commit"
  for f in $files; do
    [ "$f" = tests/engine/day/speaking.test.ts ] || [ "$f" = tests/e2e/god-day.spec.ts ] && continue
    [ -f "$f" ] || { echo "removed: $f"; continue; }
    git diff --name-only "$base" -- "$f" | sed 's/^/changed: /'
  done
)"
report "$out" "existing test files unchanged but speaking.test.ts and god-day.spec.ts"

# 5. Engine: no speakerGranted refusal; events and commands unchanged; keys.ts only drops 'speakerGranted' from
#    ENGINE_KEYS.disabled (user's choice (a)); granted written only in DayStarted.
out="$( {
  grep -rnE "key: *'speakerGranted'" src/engine | sed 's/^/speakerGranted still given: /'
  git diff --name-only "$base" -- src/engine/events.ts src/engine/commands.ts | sed 's/^/changed: /'
  # keys.ts: the only change is dropping 'speakerGranted' from ENGINE_KEYS.disabled (the user chose option a, 2026-12-21).
  BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
let old = "";
try { old = execFileSync("git", ["show", `${process.env.BASE}:src/engine/keys.ts`], { encoding: "utf8" }); }
catch { console.log("src/engine/keys.ts not readable at the base commit"); process.exit(0); }
const from = "  disabled: [\x27selfSaveUsed\x27, \x27citizenMarkUsed\x27, \x27mafiaMarkUsed\x27, \x27speakerGranted\x27, \x27challengeTaken\x27, \x27silencedToday\x27, \x27isSpeaker\x27],\n";
const to = "  disabled: [\x27selfSaveUsed\x27, \x27citizenMarkUsed\x27, \x27mafiaMarkUsed\x27, \x27challengeTaken\x27, \x27silencedToday\x27, \x27isSpeaker\x27],\n";
if (!old.includes(from)) console.log("keys.ts at the base has no disabled line with speakerGranted");
else if (readFileSync("src/engine/keys.ts", "utf8") !== old.replace(from, to)) console.log("src/engine/keys.ts changed beyond removing speakerGranted from disabled");
'
  grep -rnE '\bgranted\b' --include='*.ts' src/engine | grep -v '^src/engine/types.ts:' | grep -vE '^src/engine/evolve\.ts:[0-9]+: +granted: \[\],$' | sed 's/^/granted used: /'
  [ "$(grep -cE '^ +granted: \[\],$' src/engine/evolve.ts)" = 1 ] || echo "granted is not initialised once in evolve.ts"
} )"
report "$out" "engine: no speakerGranted refusal, events/commands unchanged, keys.ts only drops speakerGranted, granted only initialised"

# 6. Views: the only changed type line is `waiting?: PlayerId` in PublicView.day; no wholesale copy.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const now = readFileSync("src/views/types.ts", "utf8");
let old = "";
try { old = execFileSync("git", ["show", `${process.env.BASE}:src/views/types.ts`], { encoding: "utf8" }); }
catch { console.log("src/views/types.ts not readable at the base commit"); process.exit(0); }
const blocks = (raw) => {
  const src = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const out = new Map();
  for (const m of src.matchAll(/export type (\w+) = \{/g)) {
    let i = m.index + m[0].length, depth = 1;
    for (; i < src.length && depth > 0; i++) {
      if (src[i] === "{") depth++;
      else if (src[i] === "}") depth--;
    }
    const body = src.slice(m.index, i).split("\n").map((l) => l.trim()).filter((l) => l).join("\n");
    out.set(m[1], body);
  }
  return out;
};
const a = blocks(old), b = blocks(now);
if (!a.size) console.log("no view type block found at the base");
for (const [k, v] of a) {
  if (!b.has(k)) { console.log(`type ${k} removed`); continue; }
  const want = k === "PublicView" ? v.replace("challenged?: PlayerId;\n", "challenged?: PlayerId;\nwaiting?: PlayerId;\n") : v;
  if (k === "PublicView" && want === v) console.log("PublicView.day.challenged not found at the base");
  if (b.get(k) !== want) console.log(`type ${k} changed${k === "PublicView" ? " beyond day.waiting" : ""}`);
}
for (const k of b.keys()) if (!a.has(k)) console.log(`type ${k} added`);
')"
out2="$(grep -rnE '\.\.\.(state|game|g|player|p|night|day|timer|published)\b|structuredClone\(|Object\.assign\(' --include='*.ts' src/views | sed 's/^/wholesale copy: /')"
report "$(printf '%s\n%s' "$out" "$out2" | sed '/^$/d')" "views: only day.waiting added; no wholesale copy"

# 7. Clients: only the two laptop day screens; fa.json unchanged.
out="$( {
  { git diff --name-only "$base" -- src/client; git ls-files -o --exclude-standard -- src/client; } | sort -u |
    grep -vxE 'src/client/themes/(a|b)/public/Day\.tsx' | sed 's/^/changed: /'
} )"
report "$out" "client: only themes/{a,b}/public/Day.tsx changed; fa.json unchanged"

# 8. Rules text.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const text = readFileSync("docs/design/rules.md", "utf8");
const m = text.match(/^### R26\b[\s\S]*?(?=^### )/m);
if (!m) { console.log("no ### R26 section"); process.exit(0); }
const r26 = m[0].replace(/\s+/g, " ");
if (r26.includes("at most one challenge during his long turn")) console.log("R26 still says at most one challenge during his long turn");
for (const s of ["before the first speaker", "between two turns"]) if (!r26.includes(s)) console.log(`R26 lacks "${s}"`);
// The diff touches only lines inside ### R26: everything outside the section is the same at the base.
let old = "";
try { old = execFileSync("git", ["show", `${process.env.BASE}:docs/design/rules.md`], { encoding: "utf8" }); }
catch { console.log("rules.md not readable at the base commit"); process.exit(0); }
const outside = (s) => s.replace(/^### R26\b[\s\S]*?(?=^### )/m, "");
if (outside(old) !== outside(text)) console.log("rules.md changed outside ### R26");
')"
report "$out" "R26 says the new rule; rules.md changed only inside R26"

# 9. Layout (UI review round 1): in every public laptop day shot of S22, in both themes, the roster ends inside 720 px
#    and nothing on the day stage reaches below the roster's top. The screenshots check runs `npm run shots` into
#    plans/S22/shots first; tests/shots/run.ts records theme A in layout-a.json and theme B in layout-b.json.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const shots = ["day-challenge-alone", "day-challenge"];
for (const [file, suffix] of [["plans/S22/shots/layout-b.json", ""], ["plans/S22/shots/layout-a.json", "-a"]]) {
  if (!existsSync(file)) { console.log(`${file} missing`); continue; }
  const entries = JSON.parse(readFileSync(file, "utf8"));
  for (const s of shots) {
    const name = `public-tv-${s}${suffix}`;
    const e = entries.find((x) => x.name === name);
    if (!e) { console.log(`no layout for ${name} in ${file}`); continue; }
    if (e.viewport.width !== 1280 || e.viewport.height !== 720) console.log(`${name} was not shot at 1280x720`);
    if (!e.roster) { console.log(`${name} has no roster`); continue; }
    if (e.stageBottom === null) console.log(`${name} has no day stage`);
    if (e.roster.bottom > 720) console.log(`${name}: the roster ends at ${e.roster.bottom} px, below 720`);
    if (e.stageBottom !== null && e.stageBottom > e.roster.top) console.log(`${name}: the day stage ends at ${e.stageBottom} px, over the roster at ${e.roster.top}`);
  }
}
')"
report "$out" "S22 public day shots of both themes keep the roster inside 720 px, clear of the day stage"

[ "$fails" -eq 0 ] || { echo "FAIL: S22 checks ($fails)"; exit 1; }
echo "ok: S22 checks"
