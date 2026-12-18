#!/usr/bin/env bash
# S4 checks: every planned night-engine test passed, the engine's reason keys match the S3 and S4 Persian
# string tables, and no role-id literal in src/engine/night/. Typecheck, lint and tests already ran in the
# toolchain check.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S4: $1"; }
ok() { echo "ok: S4: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Every test name from the plan's "Tests first" (and the four updated S3 tests) is a passed testcase.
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
  "[R2] the Sleepwalker who sacrificed is in the next morning\x27s dead list by id only, no role or cause",
  "[R2] 3 mafia and 4 citizens, the Sleepwalker sacrifices: 3 against 3 and winCheck says mafia",
  "[R4] mafia shoot the Professional, he shoots the Godfather, no Bodyguard: both die",
  "[R4] mafia shoot the Doctor who saved himself: the Doctor lives",
  "[R4] mafia shoot the Professional, he shoots an unsaved Dr. Lecter: both die",
  "[R4] mafia shoot the Detective: his answer that night stands and is recorded",
  "[R5] mafia target C, Doctor saved C: C lives",
  "[R5] mafia target C, Doctor saved D: C dies",
  "[R5] no shot: nobody dies from the mafia",
  "[R5] the mafia step offers no mafia-side player",
  "[R6] whole shield, no save: the Die-hard lives, the shield breaks, the morning shows nothing",
  "[R6] broken shield, no save: the Die-hard dies",
  "[R6] whole shield, Doctor saved him: lives, shield still whole",
  "[R6] broken shield, Doctor saved him: lives",
  "[R7] self-save used: the Doctor\x27s own tile is disabled \"self-save already used\"",
  "[R7] P saved on night 1 is offered on night 2",
  "[R7] Doctor saved mafia M, the Professional shoots M: M dies",
  "[R8] Professional shoots citizen C whom the Doctor saved: C lives, the Professional dies",
  "[R8] Professional shoots the Die-hard with a whole shield: unharmed, shield whole, the Professional dies",
  "[R8] Professional shoots Simple mafia M, Dr. Lecter saved someone else: M dies",
  "[R9] Dr. Lecter saved M, the Professional shoots M: M lives",
  "[R9] Lecter\x27s self-save used: his own tile is disabled \"self-save already used\"",
  "[R9] the Dr. Lecter step offers only living mafia-side players",
  "[R10] shot at the Godfather, Bodyguard alive and unsaved: Bodyguard dies, Godfather lives",
  "[R10] shot at the Godfather, Lecter saved the Bodyguard: nobody dies",
  "[R10] shot at the Godfather, Lecter saved the Godfather: Bodyguard dies, Godfather lives",
  "[R10] direct shot, whole shield: the Bodyguard lives, the shield breaks",
  "[R10] direct shot, broken shield, no save: the Bodyguard dies",
  "[R10] Bodyguard dead, no Lecter save: the Godfather dies",
  "[R11] unmarked Simple mafia: answer \"mafia\"",
  "[R11] the Godfather: answer \"citizen\"",
  "[R11] Joker marked citizen C tonight: answer \"mafia\"",
  "[R11] Joker marked M on night 2: answer about M on night 3 is \"mafia\"",
  "[R11] Joker marks the Godfather: answer \"citizen\", mafia-side mark spent",
  "[R11] citizen mark spent: citizen-side tiles disabled \"citizen mark already used\"",
  "[R11] Joker marks himself: answer \"citizen\", mafia-side mark spent",
  "[R12] Seller buys the Doctor on night 3, the Doctor saves C that night: C lives",
  "[R12] Doctor bought on night 3: night 4\x27s Doctor step is a fake wake \"ability sold\" and its input has no effect",
  "[R12] Godfather bought on night 2: answer on night 3 is \"mafia\"",
  "[R12] Godfather bought on night 2: answer on night 2 is \"citizen\"",
  "[R12] Die-hard with a whole shield bought on night 2, shot on night 3 unsaved: he dies",
  "[R12] Bodyguard bought: a shot at the Godfather kills him unless Lecter saved him",
  "[R12] purchase used: the Seller\x27s later step is a fake wake",
  "[R13] sacrifice: the mafia point at unsaved C, C lives",
  "[R13] sacrifice: Lecter saved M, the Professional shoots M, M dies",
  "[R13] sacrifice: Joker marked C, answer about C is \"citizen\"",
  "[R13] sacrifice: the Bodyguard still takes the shot at the Godfather",
  "[R25] the Psychiatrist step does not offer his own tile",
  "[R25] both silences used: the Psychiatrist step is a fake wake",
  "[R28] inquiry on night 2 lists Godfather, Doctor, Professional, Simple citizen in fixed order, no names",
  "[R28] a bought eliminated Doctor is listed as Doctor",
  "[R28] the Die-hard asks and is killed that night: the list is still announced",
  "[R28] both inquiries used: the Die-hard step is a fake wake",
  "[R29] Joker alive with both marks used: called as a fake wake",
  "[R29] dead Doctor, no inquiry: called as a fake wake",
  "[R29] dead Doctor listed by an inquiry: no Doctor step next night",
  "[R29] no Seller in the setup: no Seller step on any night",
  "[R29] a fake wake\x27s pause is between 5 and 9 seconds",
  "[A2] a role that reuses \"save\" under another id saves",
  "[R4] an override changes the confirmed effect and is logged with the original line",
  "[R12] Seller buys the Godfather on night 2: \"citizen\" that night, \"mafia\" on night 3",
  "[R29] one pause per step, all 5000–9000 ms, same seed same pauses",
  "[R13] sacrifice night: voided mafia-side inputs spend no use",
  "[R5] sacrifice taken back after the mafia pointed at a mafia-side player: the stale target is not shot",
  "[R11] citizen mark spent, a citizen marked on a sacrifice night that is taken back: no second citizen mark",
  "[R9] self-save spent, a self-save set on a sacrifice night that is taken back: no second self-save",
  "[R11] the Joker\x27s mark changed after the Detective\x27s answer: the answer is recorded as given",
  "[R13] sacrifice set after the Detective\x27s answer: the answer is recorded as given",
  "[R12] bought Godfather: no Bodyguard redirect",
  "[R10] Lecter saved the Bodyguard against a direct shot: lives, shield whole",
  "[R4] confirm is refused until every step is walked; inputs only on reached steps",
  "[R4] overrides: allowed outcomes per line; the answer line is refused",
  "[R5] mafia step note: Godfather decides; dead or bought Godfather: mafia agree",
  "[R6] mafia step chips for the Die-hard: whole, broken",
  "[R10] Professional step chips: citizen, Lecter-saved, Godfather with Bodyguard, first direct shot",
  "[R28] Die-hard step chip: inquiries left",
  "[R29] morning items in order: end, dead in seat order, silenced, bought, inquiry; out of order is refused",
  "[R30] full first night: night 1 has the action steps; manual adds the registration steps first",
  "[R31] tapping a player as mafia registers Simple mafia even with none in the list",
  "[A1] fold equals step-by-step evolve over three nights and days",
  "[A1] day and card commands are refused with notYet",
  "[R30] automatic dealing: the introduction night has one mafia step, no inputs, then day 1",
  "[R30] the introduction night starts only from dealing, and day 1 only from it",
  "[UX14] every reason key the engine can return is in ENGINE_KEYS",
];
for (const t of titles) {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t}`);
}
')"
report "$out" "every planned night-engine test passed"

# 2. ENGINE_KEYS (all groups) equals the key rows of plans/S3/plan.md and plans/S4/plan.md (+ refusal.badCommand,
#    already in fa.json); every S4 row has Persian text.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
const { ENGINE_KEYS } = await import(process.cwd() + "/src/engine/keys.ts");
const rows = (file) => [...readFileSync(file, "utf8").matchAll(/^\|\s*`([a-z]+\.[A-Za-z]+)`\s*\|\s*([^|]*?)\s*\|\s*[^|]*\|\s*$/gm)];
const table = new Set();
for (const file of ["plans/S3/plan.md", "plans/S4/plan.md"]) {
  const found = rows(file);
  if (!found.length) console.log(`plan table: no string rows found in ${file}`);
  for (const m of found) {
    if (file.includes("S4") && !/[\u0600-\u06FF]/.test(m[2])) console.log(`plan table: ${m[1]} has no Persian text`);
    table.add(m[1]);
  }
}
const engine = new Set(Object.entries(ENGINE_KEYS).flatMap(([group, keys]) => keys.map((k) => `${group}.${k}`)));
const already = new Set(["refusal.badCommand"]);
for (const k of engine) if (!table.has(k) && !already.has(k)) console.log(`ENGINE_KEYS has ${k}, which is not in the plan tables`);
for (const k of table) if (!engine.has(k)) console.log(`plan tables have ${k}, which is not in ENGINE_KEYS`);
')"
report "$out" "ENGINE_KEYS match the S3 and S4 string tables"

# 3. No role-id string literal (single or double quotes) in src/engine/night/.
out="$(node --input-type=module -e '
import { existsSync, readdirSync, readFileSync } from "node:fs";
const { ROLE_IDS } = await import(process.cwd() + "/src/engine/ids.ts");
const dir = "src/engine/night";
if (!existsSync(dir)) { console.log(`${dir}/ missing`); process.exit(0); }
const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith(".ts"));
if (!files.length) console.log(`${dir}/ has no .ts file`);
for (const f of files) {
  readFileSync(`${dir}/${f}`, "utf8").split("\n").forEach((line, i) => {
    for (const id of ROLE_IDS) if (line.includes(`\x27${id}\x27`) || line.includes(`"${id}"`)) console.log(`${dir}/${f}:${i + 1} names role ${id}`);
  });
}
')"
report "$out" "no role-id literal in src/engine/night/"

[ "$fails" -eq 0 ] || { echo "FAIL: S4 checks ($fails)"; exit 1; }
echo "ok: S4 checks"
