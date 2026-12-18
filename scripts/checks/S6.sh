#!/usr/bin/env bash
# S6 checks: every planned day-engine test passed, the engine's reason keys match the S3, S4 and S6 Persian
# string tables, no role-id literal in src/engine/night/ or src/engine/day/, and only endGame writes GameEnded.
# Typecheck, lint and tests already ran in the toolchain check.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S6: $1"; }
ok() { echo "ok: S6: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Every test name from the plan's "Tests first" (the S6 titles, the renamed [A1] and the two updated [R30]
#    tests) is a passed testcase.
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
  "[R1] 3 mafia, 4 citizens: mafia kill A, the Professional shoots citizen B: 3 against 2, the hint says mafia",
  "[R1] 2 mafia, 3 citizens: a citizen voted out: 2 against 2, the hint says mafia",
  "[R1] 1 mafia, 2 citizens: the last mafia voted out: the hint says citizens",
  "[R1] 1 mafia, 2 citizens: mafia kill a citizen, the Professional kills the last mafia: citizens, checked first",
  "[R1] the hint is set after night confirmation and after each Eliminated; no command but endGame writes GameEnded",
  "[R21] 9 alive: 5 hands send P to defense, 4 do not",
  "[R21] 10 alive: 5 hands send P to defense",
  "[R21] V raises for both P and Q: both counts include him",
  "[R21] thresholds use living and eligible counts, never the counted hands",
  "[R21] the accusation sheet lists every living player in seat order from the start seat",
  "[R22] 9 alive, P alone in defense: 4 of 8 eligible eliminate P, 3 do not",
  "[R22] P 4, Q 3 with 7 eligible: P is eliminated",
  "[R22] P 3, Q 3, R 0 with 6 eligible: P and Q go to the death lottery",
  "[R22] P 4, Q 2 with 7 eligible: the console warns 6 of 7 entered",
  "[R22] nobody in defense: no elimination vote and the day ends without an elimination",
  "[R22] defense turns run in seat order from the start seat; defendants are not eligible",
  "[R23] P and Q tied, P calls card 2 and it is red: P is eliminated, Q stays",
  "[R23] P, Q and R tied: exactly one is eliminated, for any shuffle",
  "[R23] physical cards: God taps the eliminated player",
  "[R24] open accusation vote: after the tally is posted, published shows each accused\x27s counted votes",
  "[R24] closed elimination vote: applying publishes only who was eliminated; the tally cannot be posted",
  "[R24] defaults: accusation from the setting, one accused open, several closed; God can switch before the result",
  "[R25] P silenced on the night before: his long turn is skipped and the console moves to the next speaker",
  "[R25] P silenced: his challenge icon is disabled \"silenced today\"",
  "[R25] P silenced and in defense: he counts as a voter in the accusation vote and his defense timer runs",
  "[R26] seats 1–9, 4 eliminated, start seat 8: order 8, 9, 1, 2, 3, 5, 6, 7",
  "[R26] S granted a challenge to P: Q\x27s icon is disabled \"this speaker already granted a challenge\"",
  "[R26] P took a challenge this round: his icon is disabled \"challenge already taken this round\"",
  "[R26] S has 25 s left: the challenge pauses him at 25 s and he resumes from 25 s",
  "[R26] pause, resume and extend change the running timer; a system timerElapsed before the end is refused",
  "[R26] no challenge during defense; one long turn each",
  "[R27] P and Q in defense, Mayor unused, signals Q: Q is eliminated and no vote is held",
  "[R27] P and Q in defense, Mayor signals cancel: nobody is eliminated that day",
  "[R27] only P in defense: no Mayor call, the one-accused vote runs",
  "[R27] the Mayor in defense with P: the call is marked no effect",
  "[R27] the Mayor dead, role not public, two in defense: the call is still made",
  "[R27] bought, used or dead Mayor: no effect; dead and public: no call; the vote waits for the call",
  "[UX1] with a hint, play goes on; endGame writes GameEnded with the hinted side; without a hint it is refused; nothing is accepted after the end",
  "[R33] speakingOrder follows a moved seat",
  "[R30] introduction day: speaking only, votes refused, then night 1 with the action steps",
  "[A1] callNight closes the day with NightCalled and starts the next night",
  "[A1] fold equals step-by-step evolve over a full day: speaking, challenge, both votes, Mayor, lottery",
  "[A1] card commands are refused with notYet",
  "[R30] the introduction night starts only from dealing, and day 1 only from it",
  "[R30] full first night: night 1 has the action steps; manual adds the registration steps first",
  "[R22] the only defendant leaves the table: no elimination vote, the day ends without an elimination",
  "[R22] a defendant leaves during the elimination vote: only living defendants are counted",
  "[R23] a tied player who left the table cannot be picked, and the night can then be called",
  "[R23] app cards: once the app has shuffled, a physical tap is refused",
  "[R27] a defendant who left cannot be signalled; with one living defendant left there is no call",
  "[R26] a speaker who left the table grants no challenge; a player who left takes none",
];
for (const t of titles) {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t}`);
}
')"
report "$out" "every planned day-engine test passed"

# 2. ENGINE_KEYS (all groups) equals the key rows of plans/S3, S4 and S6 plan.md (+ refusal.badCommand, already in
#    fa.json); every S6 row has Persian text.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
const { ENGINE_KEYS } = await import(process.cwd() + "/src/engine/keys.ts");
const rows = (file) => [...readFileSync(file, "utf8").matchAll(/^\|\s*`([a-z]+\.[A-Za-z]+)`\s*\|\s*([^|]*?)\s*\|\s*[^|]*\|\s*$/gm)];
const table = new Set();
for (const file of ["plans/S3/plan.md", "plans/S4/plan.md", "plans/S6/plan.md"]) {
  const found = rows(file);
  if (!found.length) console.log(`plan table: no string rows found in ${file}`);
  for (const m of found) {
    if (file.includes("S6") && !/[\u0600-\u06FF]/.test(m[2])) console.log(`plan table: ${m[1]} has no Persian text`);
    table.add(m[1]);
  }
}
const engine = new Set(Object.entries(ENGINE_KEYS).flatMap(([group, keys]) => keys.map((k) => `${group}.${k}`)));
const already = new Set(["refusal.badCommand"]);
for (const k of engine) if (!table.has(k) && !already.has(k)) console.log(`ENGINE_KEYS has ${k}, which is not in the plan tables`);
for (const k of table) if (!engine.has(k)) console.log(`plan tables have ${k}, which is not in ENGINE_KEYS`);
')"
report "$out" "ENGINE_KEYS match the S3, S4 and S6 string tables"

# 3. No role-id string literal (single or double quotes) in src/engine/night/ or src/engine/day/.
out="$(node --input-type=module -e '
import { existsSync, readdirSync, readFileSync } from "node:fs";
const { ROLE_IDS } = await import(process.cwd() + "/src/engine/ids.ts");
for (const dir of ["src/engine/night", "src/engine/day"]) {
  if (!existsSync(dir)) { console.log(`${dir}/ missing`); continue; }
  const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith(".ts"));
  if (!files.length) console.log(`${dir}/ has no .ts file`);
  for (const f of files) {
    readFileSync(`${dir}/${f}`, "utf8").split("\n").forEach((line, i) => {
      for (const id of ROLE_IDS) if (line.includes(`\x27${id}\x27`) || line.includes(`"${id}"`)) console.log(`${dir}/${f}:${i + 1} names role ${id}`);
    });
  }
}
')"
report "$out" "no role-id literal in src/engine/night/ or src/engine/day/"

# 4. Only endGame writes GameEnded (R1, UX1): exactly one draft('GameEnded' under src/engine/.
out="$(node --input-type=module -e '
import { readdirSync, readFileSync } from "node:fs";
const dir = "src/engine";
let n = 0;
const where = [];
for (const f of readdirSync(dir, { recursive: true }).map(String).filter((x) => x.endsWith(".ts"))) {
  const hits = readFileSync(`${dir}/${f}`, "utf8").split("draft(\x27GameEnded\x27").length - 1;
  if (hits) { n += hits; where.push(`${dir}/${f} (${hits})`); }
}
if (n !== 1) console.log(`draft(\x27GameEnded\x27 occurs ${n} times under src/engine/, expected 1: ${where.join(", ") || "none"}`);
')"
report "$out" "only endGame writes GameEnded"

[ "$fails" -eq 0 ] || { echo "FAIL: S6 checks ($fails)"; exit 1; }
echo "ok: S6 checks"
