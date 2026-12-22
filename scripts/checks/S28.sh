#!/usr/bin/env bash
# S28 checks: the planned vitest titles and the base titles passed, no removed line in terminal.test.ts, the
# terminal.json diff, the real server in both modes (labels, order, addresses serve their pages), the README.
# Titles and label texts are read from plans/S28/plan.md, so this file holds no Persian and no second copy. Every node
# block ends with a crash guard, so a crash cannot read as ok.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S28: $1"; }
ok() { echo "ok: S28: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"

# 1. Planned titles and every base title of terminal.test.ts and pairing.test.ts passed in reports/vitest.xml.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
if (!existsSync("reports/vitest.xml")) { console.log("reports/vitest.xml missing (run npm test)"); process.exit(0); }
const xml = readFileSync("reports/vitest.xml", "utf8");
const cases = [];
for (const [, attrs, inner = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g))
  cases.push({ name: decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? ""), passed: !/<(failure|error|skipped)\b/.test(inner) });
const plan = readFileSync("plans/S28/plan.md", "utf8");
const from = plan.indexOf("## Tests first");
const sect = plan.slice(from, plan.indexOf("\n## ", from + 5));
const titles = [...sect.matchAll(/^[1-4]\. `(.+?)`$/gm)].map((m) => m[1]);
if (titles.length !== 4) console.log(`plan lists ${titles.length} titles, expected 4`);
for (const f of ["tests/protocol/terminal.test.ts", "tests/protocol/pairing.test.ts"]) {
  const old = execFileSync("git", ["show", `${process.env.BASE}:${f}`], { encoding: "utf8" });
  for (const m of old.matchAll(/^\s*(?:test|it)\(\s*(\x27|")(.+?)\1\s*,/gm)) titles.push(m[2].replace(/\\\x27/g, "\x27"));
}
for (const t of titles) {
  const hit = cases.filter((c) => c.name.endsWith(t));
  if (!hit.length) console.log(`test missing: ${t}`);
  else if (!hit.every((c) => c.passed)) console.log(`test not passed: ${t}`);
}
' 2>&1)" || fail "check crashed"
report "$out" "planned and base vitest titles passed"

# 2. terminal.test.ts: no removed line against the base (the key list only gains lines); pairing and connection unchanged.
out="$(git diff "$base" -- tests/protocol/terminal.test.ts | grep -E '^-[^-]' || true)"
report "$out" "terminal.test.ts: no removed line"
out="$(git diff "$base" --stat -- tests/protocol/pairing.test.ts tests/protocol/connection.test.ts)"
[ -z "$out" ] && ok "pairing.test.ts and connection.test.ts unchanged" || fail "pairing or connection test changed"

# 3. content/terminal.json against the base: exactly the three new keys, the four table texts, the rest identical.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const now = JSON.parse(readFileSync("content/terminal.json", "utf8"));
const old = JSON.parse(execFileSync("git", ["show", `${process.env.BASE}:content/terminal.json`], { encoding: "utf8" }));
const plan = readFileSync("plans/S28/plan.md", "utf8");
const want = {};
for (const m of plan.matchAll(/^ *\| `(address|playersQr|screenAddress|godAddress)` (?:\(reworded\) |\(new\) )?\| (.+?) \|/gm)) want[m[1]] = m[2];
if (Object.keys(want).length !== 4) console.log(`plan table gives ${Object.keys(want).length} texts, expected 4`);
for (const [k, v] of Object.entries(want)) if (now[k] !== v) console.log(`terminal.json ${k} is not: ${v}`);
const added = Object.keys(now).filter((k) => !(k in old)).sort().join(",");
if (added !== "godAddress,playersQr,screenAddress") console.log(`added keys: ${added}`);
for (const k of Object.keys(old)) if (!(k in now)) console.log(`key removed: ${k}`);
for (const k of Object.keys(old)) if (k !== "address" && now[k] !== old[k]) console.log(`text changed: ${k}`);
const P = /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]/;
for (const [k, v] of Object.entries(now)) if (P.test(v)) console.log(`Persian letter in ${k}`);
' 2>&1)" || fail "check crashed"
report "$out" "content/terminal.json diff"

# 4. The real server, once in each mode.
smoke() {
  local mode="$1" tmp data dist port pid log i
  tmp="$(mktemp -d)"; data="$tmp/data"; dist="$tmp/dist"; log="$tmp/out.txt"
  mkdir -p "$dist"
  echo "<p>marker-index-s28a</p>" >"$dist/index.html"
  echo "<p>marker-god-s28b</p>" >"$dist/god.html"
  echo "<p>marker-screen-s28c</p>" >"$dist/screen.html"
  port="$(node -e 'const s=require("net").createServer();s.listen(0,"0.0.0.0",()=>{console.log(s.address().port);s.close()})')"
  if [ "$mode" = netcheck ]; then
    PORT="$port" DATA_DIR="$data" DIST_DIR="$dist" node src/server/main.ts --room=netcheck </dev/null >"$log" 2>&1 &
  else
    PORT="$port" DATA_DIR="$data" DIST_DIR="$dist" node src/server/main.ts </dev/null >"$log" 2>&1 &
  fi
  pid=$!
  for i in $(seq 1 100); do
    grep -qE '^[0-9]{6}$' "$log" 2>/dev/null && break
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.1
  done
  out="$(LOG="$log" PORT_="$port" node --input-type=module -e '
import { readFileSync } from "node:fs";
const d = JSON.parse(readFileSync("content/terminal.json", "utf8"));
const lines = readFileSync(process.env.LOG, "utf8").split("\n");
const port = process.env.PORT_;
const order = ["address", "playersQr", "screenAddress", "godAddress", "godQr", "godPin"];
let last = -1;
for (const k of order) {
  const i = lines.indexOf(d[k]);
  if (i < 0) { console.log(`label not printed: ${k}`); continue; }
  if (i <= last) console.log(`label out of order: ${k}`);
  last = i;
}
const at = (k) => lines.indexOf(d[k]);
const players = lines[at("address") + 1] ?? "";
if (!new RegExp(`^http://[^ ]+:${port}/$`).test(players)) console.log(`players address wrong: ${players}`);
if (lines[at("screenAddress") + 1] !== `${players}screen`) console.log(`screen address wrong: ${lines[at("screenAddress") + 1]}`);
if (lines[at("godAddress") + 1] !== `${players}god`) console.log(`God address wrong: ${lines[at("godAddress") + 1]}`);
' 2>&1)" || fail "check crashed"
  report "$out" "$mode: labels in order, addresses built from the players' address"
  local p marker body
  for p in "/:marker-index-s28a" "/screen:marker-screen-s28c" "/god:marker-god-s28b"; do
    body="$(curl -s --max-time 5 "http://127.0.0.1:$port${p%%:*}")"
    marker="${p#*:}"
    [[ "$body" == *"$marker"* ]] && ok "$mode: GET ${p%%:*} serves its page" || fail "$mode: GET ${p%%:*} did not serve $marker"
  done
  kill -TERM "$pid" 2>/dev/null
  for i in $(seq 1 50); do kill -0 "$pid" 2>/dev/null || break; sleep 0.1; done
  kill -0 "$pid" 2>/dev/null && { fail "$mode: server still running after SIGTERM"; kill -KILL "$pid" 2>/dev/null; }
  rm -rf "$tmp"
}
smoke game
smoke netcheck

# 5. README: the Start section names the three addresses in order; "game address" is gone from Start and checklist.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
const s = readFileSync("README.md", "utf8");
const sec = (a, b) => { const i = s.indexOf(a); return s.slice(i, s.indexOf(b, i + 1)); };
const start = sec("## Start", "\n## ");
const check = sec("## Game night checklist", "\n## ");
const a = start.search(/players. address/i), b = start.search(/shared screen.s address/i), c = start.search(/God.s address/i);
if (a < 0 || b < 0 || c < 0 || !(a < b && b < c)) console.log("README Start does not name the players, shared screen and God addresses in order");
if (/game address/i.test(start) || /game address/i.test(check)) console.log("README still says game address");
' 2>&1)" || fail "check crashed"
report "$out" "README Start and checklist"

if [ "$fails" -gt 0 ]; then echo "FAIL: S28 ($fails problem(s))"; exit 1; fi
echo "ok: S28 checks"
