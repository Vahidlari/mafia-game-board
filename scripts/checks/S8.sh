#!/usr/bin/env bash
# S8 checks: every planned server-wiring, view and secrecy test passed, SERVER_KEYS match the S8 string table, the views
# copy no state record wholesale, no console output outside the terminal module, the seven fixture games exist, and
# the secrecy check is armed. Typecheck, lint and tests already ran in the toolchain check.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S8: $1"; }
ok() { echo "ok: S8: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Every test name from the plan's "Tests first" is a passed testcase.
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
  "[SECRECY:player] across every fixture state, no player view holds a role but its own or a public one, nor a secret key",
  "[SECRECY:public] across every fixture state, no public view holds a role, a side or a secret key before the end",
  "[SECRECY:player] the leak detector flags a projection that spreads the full player record",
  "[SECRECY:player] at night a player view is only the theme and the phase",
  "[SECRECY:public] night deaths, the silenced, the bought and the inquiry list stay hidden until God publishes each",
  "[R34] P is mafia: his roster shows the other mafia exactly like everyone else",
  "[R34] D is dizzy: the public view equals the same state without dizziness",
  "[R34] the inquiry listed the Doctor and a Simple citizen: no role is attached to any name on the public roster",
  "[R1] a reached win leaves every player and public view unchanged until God taps End game",
  "[SECRECY:player] automatic dealing, every role, dizziness, purchase, inquiry, end: every phone frame passes the role, side and key checks",
  "[SECRECY:public] automatic dealing, every role, dizziness, purchase, inquiry, end: every public frame passes the checks",
  "[SECRECY:player] manual dealing with a right Beautiful Mind guess: every phone frame passes the checks",
  "[SECRECY:public] manual dealing with a right Beautiful Mind guess: every public frame passes the checks",
  "[R31] automatic dealing: each phone\x27s frames hold exactly its own role and the public socket none",
  "[R31] manual registration complete: P\x27s phone shows the role God registered once the introduction night ends",
  "[R34] P is eliminated: his reconnect snapshot holds no more roles than a living player\x27s",
  "[R34] God taps End game: the public screen and every phone get every player\x27s role",
  "[R3] with the hint, God taps End game: no card is drawn and the public screen shows the end",
  "[A3] during a whole night of God steps no phone gets a frame and the public screen gets only the night scene",
  "[A4] a resent command gets the stored ack and is applied once, also after a restart",
  "[A4] a tap made on an earlier step is refused stale",
  "[A4] players and the public cannot send commands; timerElapsed from God is refused",
  "[A6] restart mid-night: every client reconnects to the same view",
  "[A5] restart mid-timer: the turn still ends on time",
  "[A6] an unreadable game file is not loaded and the terminal names it",
  "[A6] folding 1,000 events prints its time and stays under 250 ms",
  "[UX5] undo of a published morning item returns the public view to the earlier state",
  "[UX5] undo removes the newest command with any timer end after it; the same undo id again changes nothing, also after a restart",
  "[UX5] the game creation cannot be undone",
  "[UX8] a phone joins with a free profile or a new one; a claimed profile is refused",
  "[UX8] a duplicate name in one game is refused nameTaken",
  "[UX8] after dealing only unclaimed players of the game can be claimed",
  "[UX8] releasing a claim sends that phone back to the join view",
  "[UX8] God adds a phoneless player, edits a profile, and cannot delete one in the game",
  "[UX8] avatar upload: JPEG and WebP under 300 KB are stored; over 300 KB, PNG bytes named .jpg, or no token are refused",
  "[UX13] the last theme is saved in prefs and offered for the next game",
  "[D9] every fixture game folds and equals what build.ts produces",
  "[SECRECY:player] God closes the game mid-day: every phone goes to the join view and no frame holds a role",
  "[SECRECY:public] God closes the game mid-night: the public screen goes to the no-game view and no frame holds a role or a winner",
  "[A6] a closed game is not reloaded after a restart and God can create a new game",
];
for (const t of titles) {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t}`);
}
// The S1 netcheck tests stay and pass.
for (const t of ["[A4] duplicate command applied once, same ack twice", "[A5] restart resumes the demo timer"]) {
  if (!cases.some((c) => (c.name === t || c.name.endsWith(` > ${t}`)) && c.passed)) console.log(`netcheck test not passed: ${t}`);
}
')"
report "$out" "every planned S8 test passed"

# 2. SERVER_KEYS equals the refusal rows of the S8 string table; each row has Persian text; no engine key repeats.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
const { SERVER_KEYS } = await import(process.cwd() + "/src/protocol/keys.ts");
const { ENGINE_KEYS } = await import(process.cwd() + "/src/engine/keys.ts");
const rows = [...readFileSync("plans/S8/plan.md", "utf8").matchAll(/^\|\s*`(refusal\.[A-Za-z]+)`\s*\|\s*([^|]*?)\s*\|\s*[^|]*\|\s*$/gm)];
if (!rows.length) console.log("plan table: no refusal rows in plans/S8/plan.md");
const table = new Set();
for (const m of rows) {
  if (!/[\u0600-\u06FF]/.test(m[2])) console.log(`plan table: ${m[1]} has no Persian text`);
  table.add(m[1].slice("refusal.".length));
}
const server = new Set(SERVER_KEYS);
for (const k of server) if (!table.has(k)) console.log(`SERVER_KEYS has ${k}, which is not in the S8 table`);
for (const k of table) if (!server.has(k)) console.log(`the S8 table has refusal.${k}, which is not in SERVER_KEYS`);
const engine = new Set(Object.values(ENGINE_KEYS).flat());
for (const k of server) if (engine.has(k)) console.log(`SERVER_KEYS repeats the engine key ${k}`);
')"
report "$out" "SERVER_KEYS match the S8 string table"

# 3. Views are built field by field: no spread of a state record, no structuredClone, no Object.assign in src/views/.
out="$(node --input-type=module -e '
import { existsSync, readdirSync, readFileSync } from "node:fs";
const dir = "src/views";
if (!existsSync(dir)) { console.log("src/views/ missing"); process.exit(0); }
const bad = /\.\.\.(state|game|g|player|p|night|day|timer|published)\b|structuredClone\(|Object\.assign\(/;
for (const f of readdirSync(dir, { recursive: true }).map(String).filter((x) => x.endsWith(".ts"))) {
  readFileSync(`${dir}/${f}`, "utf8").split("\n").forEach((line, i) => {
    if (bad.test(line)) console.log(`${dir}/${f}:${i + 1} copies state: ${line.trim()}`);
  });
}
')"
report "$out" "src/views/ copies no state record wholesale"

# 4. No console output in src/server/, src/views/ or src/protocol/: terminal lines go through terminal.ts.
out="$(node --input-type=module -e '
import { existsSync, readdirSync, readFileSync } from "node:fs";
for (const dir of ["src/server", "src/views", "src/protocol"]) {
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir, { recursive: true }).map(String).filter((x) => x.endsWith(".ts"))) {
    readFileSync(`${dir}/${f}`, "utf8").split("\n").forEach((line, i) => {
      if (/\bconsole\./.test(line)) console.log(`${dir}/${f}:${i + 1} uses console`);
    });
  }
}
')"
report "$out" "no console output outside the terminal module"

# 5. The seven fixture games exist and parse as { events, clock, seed }.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
for (const name of ["lobby", "dealt", "night", "morning", "day", "vote", "end"]) {
  const file = `tests/fixtures/games/${name}.json`;
  if (!existsSync(file)) { console.log(`${file} missing`); continue; }
  try {
    const d = JSON.parse(readFileSync(file, "utf8"));
    const keys = Object.keys(d).sort().join(",");
    if (keys !== "clock,events,seed" || !Array.isArray(d.events) || !d.events.length || typeof d.clock !== "number" || typeof d.seed !== "number") {
      console.log(`${file} is not { events, clock, seed }`);
    }
  } catch {
    console.log(`${file} is not valid JSON`);
  }
}
')"
report "$out" "the seven fixture games exist"

# 6. The secrecy check is armed.
if grep -qx "secrecy" scripts/checks/armed; then ok "secrecy is armed"; else fail "secrecy is not in scripts/checks/armed"; fi

[ "$fails" -eq 0 ] || { echo "FAIL: S8 checks ($fails)"; exit 1; }
echo "ok: S8 checks"
