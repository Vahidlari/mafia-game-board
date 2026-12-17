#!/usr/bin/env bash
# S1 checks: npm scripts and exact versions, no Persian in src/, terminal.json, required tests passed,
# and a smoke run of the real server (HTTP entries, traversal, /ws hello, caffeinate, clean stop).
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=()
fail() { fails+=("$1"); echo "FAIL: S1: $1"; }
ok() { echo "ok: S1: $1"; }

# 1. npm scripts and exact dependency versions.
out="$(node -e '
const pkg = JSON.parse(require("fs").readFileSync("package.json", "utf8"));
const problems = [];
for (const s of ["typecheck", "lint", "test", "build", "start", "netcheck", "e2e", "shots"]) {
  if (!pkg.scripts || !pkg.scripts[s]) problems.push(`package.json lacks script ${s}`);
}
for (const field of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
  for (const [name, version] of Object.entries(pkg[field] || {})) {
    if (!/^\d+\.\d+\.\d+$/.test(version)) problems.push(`${field}.${name} is not an exact version: ${version}`);
  }
}
console.log(problems.join("\n"));
')"
if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "package.json scripts and exact versions"; fi

# 2. No Persian letter in any file under src/ (the strings-static letter set).
out="$(node -e '
const fs = require("fs"), path = require("path");
const PERSIAN = /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]/;
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d).flatMap((n) => { const f = path.join(d, n); return fs.statSync(f).isDirectory() ? walk(f) : [f]; }) : [];
const files = walk("src");
if (!files.length) console.log("no files under src/");
for (const f of files) fs.readFileSync(f, "utf8").split("\n").forEach((line, i) => { if (PERSIAN.test(line)) console.log(`${f}:${i + 1}: Persian text in src/`); });
')"
if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "no Persian in src/"; fi

# 3. content/terminal.json: valid JSON, every planned key, each non-empty, no Persian letter in any value
#    (terminal output is English by the user's decision after the S1 human check).
out="$(node -e '
const fs = require("fs");
let data;
try { data = JSON.parse(fs.readFileSync("content/terminal.json", "utf8")); } catch (e) { console.log(`content/terminal.json is not valid JSON: ${e.message}`); process.exit(0); }
const keys = ["started","modeNetcheck","address","godQr","godPin","pinOnce","newCodeKey","newCode","godPaired","godStillConnected","codeLocked","noBuild","noNetwork","portBusy","keepAwake","keepAwakeFailed","sessionsReset","quit","stopped"];
for (const k of keys) if (typeof data[k] !== "string" || !data[k].trim()) console.log(`content/terminal.json lacks ${k}`);
const PERSIAN = /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]/;
for (const [k, v] of Object.entries(data)) {
  if (PERSIAN.test(String(v))) console.log(`content/terminal.json: Persian letter in ${k}`);
}
')"
if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "content/terminal.json"; fi

# 4. Every required test name matches a passed test case in reports/vitest.xml.
out="$(node --input-type=module -e '
import { existsSync } from "node:fs";
import { testCases } from "./scripts/lib.mjs";
if (!existsSync("reports/vitest.xml")) { console.log("reports/vitest.xml missing (run npm test)"); process.exit(0); }
const required = [
  "[A4] audience: no token on screen gets the public view",
  "[A4] audience: player token gets the player view",
  "[A4] audience: God token gets the God view",
  "[A4] hello with an audience field is refused",
  "[A4] unknown token is cleared",
  "[A10] pairing code works once",
  "[A10] PIN pairs like the QR code",
  "[A10] pairRequest allowed by a paired God gives a God token",
  "[A10] rejected request gets no token",
  "[A10] ten wrong codes lock pairing",
  "[A10] g key makes a fresh code only when no God is connected",
  "[A4] duplicate command applied once, same ack twice",
  "[A4] stale at refused, nothing changes",
  "[A4] command from a player is refused",
  "[A5] restart keeps God and player tokens",
  "[A5] restart resumes the demo timer",
  "[A5] timer overdue at restart ends at once",
  "[A5] timer service fires once at endsAt",
  "[A4] reconnect backoff 0.5 1 2 3 3 s",
  "[A4] fresh full view after reconnect",
  "[A4] queued God commands resent in order, applied once",
  "[A5] clock offset: server 5 s ahead, remaining within 50 ms",
  "[A5] clockOffset takes the median of the 5 lowest-RTT samples",
  "[A4] silent socket dropped within 25 s",
  "[A6] qrcode renders terminal text and SVG offline",
  "[D8] terminal prints address, QR and code with labels from content/terminal.json",
  "[A8] lint: engine fixture with node:fs import fails",
  "[A8] lint: engine fixture with Date.now fails",
  "[A8] lint: engine fixture with Math.random fails",
  "[A8] lint: clean engine fixture passes",
  "[A8] lint: client importing server fails",
  "[SECRECY:public] public frames never hold a pairing code, token or pair request",
  "[SECRECY:player] player frames never hold a pairing code, token or pair request",
];
const cases = testCases();
for (const name of required) {
  const matching = cases.filter((c) => c.name.endsWith(name));
  if (!matching.length) console.log(`required test missing: ${name}`);
  else if (!matching.every((c) => c.passed)) console.log(`required test not passed: ${name}`);
}
')"
if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "required tests passed"; fi

# 5. Smoke run of the real server.
smoke() {
  local tmp data dist port pid log had_data i
  had_data=0; [ -e data ] && had_data=1
  tmp="$(mktemp -d)"
  data="$tmp/data"; dist="$tmp/dist"; log="$tmp/out.txt"
  mkdir -p "$dist"
  echo "<p>marker-index-7f3a</p>" >"$dist/index.html"
  echo "<p>marker-god-91c2</p>" >"$dist/god.html"
  echo "<p>marker-screen-4b8e</p>" >"$dist/screen.html"
  port="$(node -e 'const s=require("net").createServer();s.listen(0,"0.0.0.0",()=>{console.log(s.address().port);s.close()})')"

  PORT="$port" DATA_DIR="$data" DIST_DIR="$dist" node src/server/main.ts </dev/null >"$log" 2>&1 &
  pid=$!

  local labels
  labels="$(node -e 'const d=JSON.parse(require("fs").readFileSync("content/terminal.json","utf8"));console.log([d.address,d.godQr,d.godPin].join("\n"))')"
  local ready=0
  for i in $(seq 1 100); do
    if grep -qE "^http://[^ ]*:$port(/|$)" "$log" 2>/dev/null && grep -qE '^[0-9]{6}$' "$log" 2>/dev/null; then ready=1; break; fi
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.1
  done
  if [ "$ready" -ne 1 ]; then
    fail "smoke: no address line with port $port and 6-digit code within 10 s"
    sed 's/^/  | /' "$log" | head -40
  else
    local missing=0
    while IFS= read -r label; do grep -qxF "$label" "$log" || { fail "smoke: terminal lacks label: $label"; missing=1; }; done <<<"$labels"
    [ "$missing" -eq 0 ] && ok "smoke: terminal shows labels, address with port and 6-digit code"
  fi

  local p marker body code
  for p in "/:marker-index-7f3a" "/god:marker-god-91c2" "/screen:marker-screen-4b8e"; do
    body="$(curl -s --max-time 5 "http://127.0.0.1:$port${p%%:*}")"
    marker="${p#*:}"
    [[ "$body" == *"$marker"* ]] && ok "smoke: GET ${p%%:*} serves its entry" || fail "smoke: GET ${p%%:*} did not serve $marker"
  done
  code="$(curl -s --path-as-is -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:$port/../package.json")"
  [ "$code" = "404" ] && ok "smoke: /../package.json is 404" || fail "smoke: /../package.json gave $code"

  out="$(node --input-type=module -e '
const url = `ws://127.0.0.1:${process.argv[1]}/ws`;
const run = (hello) => new Promise((resolve) => {
  const ws = new WebSocket(url); const got = [];
  const timer = setTimeout(() => { try { ws.close(); } catch {} resolve({ got, code: null }); }, 3000);
  ws.onopen = () => ws.send(JSON.stringify(hello));
  ws.onmessage = (e) => { got.push(JSON.parse(String(e.data))); if (!hello.audience && got.some((f) => f.frame === "view")) { clearTimeout(timer); ws.close(); resolve({ got, code: "view" }); } };
  ws.onclose = (e) => { clearTimeout(timer); resolve({ got, code: e.code }); };
});
const a = await run({ frame: "hello", clientId: "smoke-a", entry: "screen" });
if (!a.got.some((f) => f.frame === "view")) console.log("smoke: hello{entry:screen} got no view within 3 s");
const b = await run({ frame: "hello", clientId: "smoke-b", entry: "screen", audience: "god" });
if (b.code !== 4400) console.log(`smoke: hello with audience not closed with 4400 (got ${b.code})`);
if (b.got.some((f) => f.frame === "view")) console.log("smoke: hello with audience received a view");
' "$port" 2>&1)"
  if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "smoke: /ws public view, audience field refused"; fi

  if [ "$(uname)" = Darwin ]; then
    if pgrep -f "caffeinate -dims -w $pid" >/dev/null; then ok "smoke: caffeinate -dims -w $pid runs"; else fail "smoke: no caffeinate -dims -w $pid"; fi
  fi

  kill -TERM "$pid" 2>/dev/null
  local exited=0
  for i in $(seq 1 50); do kill -0 "$pid" 2>/dev/null || { exited=1; break; }; sleep 0.1; done
  if [ "$exited" -eq 1 ]; then ok "smoke: server exits on SIGTERM"; else fail "smoke: server still running 5 s after SIGTERM"; kill -KILL "$pid" 2>/dev/null; fi
  if [ "$(uname)" = Darwin ]; then
    local gone=0
    for i in $(seq 1 50); do pgrep -f "caffeinate -dims -w $pid" >/dev/null || { gone=1; break; }; sleep 0.1; done
    if [ "$gone" -eq 1 ]; then ok "smoke: caffeinate gone after stop"; else fail "smoke: caffeinate still running 5 s after stop"; pkill -f "caffeinate -dims -w $pid"; fi
  fi
  if [ "$had_data" -eq 0 ] && [ -e data ]; then fail "smoke: data/ was created in the repo"; fi
  rm -rf "$tmp"
  [ -e "$tmp" ] && fail "smoke: temp dir not removed: $tmp"
}
smoke

if [ "${#fails[@]}" -gt 0 ]; then
  echo "FAIL: S1 (${#fails[@]} problem(s))"
  exit 1
fi
echo "ok: S1 checks"
