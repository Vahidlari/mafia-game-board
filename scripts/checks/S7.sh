#!/usr/bin/env bash
# S7 checks: every planned last-move card test passed, the engine's reason keys match the S3, S4, S6 and S7 Persian
# string tables, no role-id literal in src/engine/night/, day/ or cards/, only endGame writes GameEnded, and the
# draws use no randomness (they come from the deck shuffled at dealing). Typecheck, lint and tests already ran in
# the toolchain check.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S7: $1"; }
ok() { echo "ok: S7: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Every test name from the plan's "Tests first" (the S7 titles, the renamed [A1] and the two updated S6 tests)
#    is a passed testcase.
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
  "[R3] 3 mafia, 4 citizens: a citizen voted out (3 against 3): the hint says mafia and no card is drawn yet",
  "[R3] with the hint, God ends the game: no card is drawn",
  "[R3] with the hint, God continues: the drawer draws; a right Beautiful Mind guess brings him back, 3 against 4, the hint is gone",
  "[R13] Final Shot active and the Sleepwalker sacrifices himself: the drawer shoots citizen C and C lives",
  "[R14] Final Shot active: the night opens with the drawer\x27s step and the mafia step offers no shot",
  "[R14] Final Shot at Simple mafia M with Dr. Lecter saving M: M dies",
  "[R14] Final Shot at citizen C with the Doctor saving C: C lives",
  "[R14] Final Shot at the Die-hard, shield whole, no Doctor save: he lives and his shield breaks",
  "[R14] Final Shot at the Godfather with the Bodyguard alive: the Godfather dies, no redirect",
  "[R15] Insomnia active: ending the day goes to the next day without a night script and every use is unchanged",
  "[R15] Insomnia active: the Sleepwalker still has his use the next day",
  "[R16] deck of Insomnia and Final Shot: after one is drawn, the next draw can only be the other",
  "[R16] every enabled card drawn: a player voted out draws nothing",
  "[R16] the Mayor eliminates a defendant: that player draws a card",
  "[R16] a player who dies at night draws no card",
  "[R16] a full game draws each enabled card at most once; with the deck off no card is ever drawn",
  "[R16] the night waits for the day\x27s card: drawn, its choice entered, Beautiful Mind published",
  "[R17] the drawer on day 2 chose P: the accusation vote of day 3 does not offer P",
  "[R17] the drawer on day 2 chose P and P died that night: on day 3 the card has no effect",
  "[R18] the drawer on day 2 chose P: day 3\x27s accusation sends nobody, P alone is in defense and the one-accused vote follows",
  "[R18] the drawer on day 2 chose P: day 3\x27s accusation sends Q, P and Q are both in defense",
  "[R19] the Doctor is dizzy: he saves citizen C, the mafia shoot C, C dies",
  "[R19] the Doctor is dizzy and saves himself: no effect, his self-save is spent",
  "[R19] the Detective is dizzy: asked about Simple mafia M, the answer is a fixed \"citizen\" with a note that it is not real",
  "[R19] the Professional is dizzy: he shoots citizen C and nobody dies, the Professional included",
  "[R19] the Sleepwalker is dizzy: he sacrifices himself, the mafia act normally, he lives and his use is spent",
  "[R19] P dizzy on day 3 with 9 voting: P\x27s hand for Q is left out of Q\x27s count; the sheet marks P uncounted and the threshold stays",
  "[R19] the Mayor is dizzy on day 3: his power does nothing and is spent",
  "[R19] the Die-hard with a whole shield is dizzy: the mafia shoot him, he lives and his shield breaks",
  "[R19] a dizzy player\x27s step is marked dizzy; the Joker\x27s, Psychiatrist\x27s, Seller\x27s and Die-hard\x27s choices are spent with no effect",
  "[R19] dizziness covers that night and the next day only, and nothing published names it",
  "[R20] citizen drawer D names P as the Detective and P is: on publishing, D is alive again and P\x27s role is public",
  "[R20] mafia drawer: only citizen-side roles are offered",
  "[R20] D names P as Simple citizen and P is one: D returns and P is shown as Simple citizen",
  "[R20] D names P as the Doctor and P is Simple mafia: D stays out and no role is shown",
  "[R20] P revealed as the Doctor and later dead: the next night has no Doctor step",
  "[R21] 9 alive and voter V dizzy: P\x27s 5 hands include V\x27s, God enters the 4 counted, P does not go to defense",
  "[A1] undoing CardDrawn and drawing again gives the same card from the same remaining deck",
  "[A1] fold equals step-by-step evolve over a game that plays every card",
  "[A1] every declared command is implemented: none is refused with notYet",
  "[UX1] with a hint, play goes on; endGame writes GameEnded with the hinted side; without a hint it is refused; nothing is accepted after the end",
  "[A1] fold equals step-by-step evolve over a full day: speaking, challenge, both votes, Mayor, lottery",
];
for (const t of titles) {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t}`);
}
')"
report "$out" "every planned last-move card test passed"

# 2. ENGINE_KEYS (all groups) equals the key rows of plans/S3, S4, S6 and S7 plan.md (+ refusal.badCommand, already
#    in fa.json); every S7 row has Persian text.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
const { ENGINE_KEYS } = await import(process.cwd() + "/src/engine/keys.ts");
const rows = (file) => [...readFileSync(file, "utf8").matchAll(/^\|\s*`([a-z]+\.[A-Za-z]+)`\s*\|\s*([^|]*?)\s*\|\s*[^|]*\|\s*$/gm)];
const table = new Set();
for (const file of ["plans/S3/plan.md", "plans/S4/plan.md", "plans/S6/plan.md", "plans/S7/plan.md"]) {
  const found = rows(file);
  if (!found.length) console.log(`plan table: no string rows found in ${file}`);
  for (const m of found) {
    if (file.includes("S7") && !/[\u0600-\u06FF]/.test(m[2])) console.log(`plan table: ${m[1]} has no Persian text`);
    table.add(m[1]);
  }
}
const engine = new Set(Object.entries(ENGINE_KEYS).flatMap(([group, keys]) => keys.map((k) => `${group}.${k}`)));
const already = new Set(["refusal.badCommand"]);
for (const k of engine) if (!table.has(k) && !already.has(k)) console.log(`ENGINE_KEYS has ${k}, which is not in the plan tables`);
for (const k of table) if (!engine.has(k)) console.log(`plan tables have ${k}, which is not in ENGINE_KEYS`);
')"
report "$out" "ENGINE_KEYS match the S3, S4, S6 and S7 string tables"

# 3. No role-id string literal (single or double quotes) in src/engine/night/, day/ or cards/.
out="$(node --input-type=module -e '
import { existsSync, readdirSync, readFileSync } from "node:fs";
const { ROLE_IDS } = await import(process.cwd() + "/src/engine/ids.ts");
for (const dir of ["src/engine/night", "src/engine/day", "src/engine/cards"]) {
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
report "$out" "no role-id literal in src/engine/night/, day/ or cards/"

# 4. Only endGame writes GameEnded (R1, R3, UX1): exactly one draft('GameEnded' under src/engine/.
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

# 5. No randomness in src/engine/cards/: draws come from the deck shuffled at dealing (decision 2).
out="$(node --input-type=module -e '
import { existsSync, readdirSync, readFileSync } from "node:fs";
const dir = "src/engine/cards";
if (!existsSync(dir)) { console.log(`${dir}/ missing`); process.exit(0); }
for (const f of readdirSync(dir, { recursive: true }).map(String).filter((x) => x.endsWith(".ts"))) {
  readFileSync(`${dir}/${f}`, "utf8").split("\n").forEach((line, i) => {
    if (/random/i.test(line)) console.log(`${dir}/${f}:${i + 1} mentions random`);
  });
}
')"
report "$out" "no randomness in src/engine/cards/"

[ "$fails" -eq 0 ] || { echo "FAIL: S7 checks ($fails)"; exit 1; }
echo "ok: S7 checks"
