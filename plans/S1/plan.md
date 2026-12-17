# S1 plan — Toolchain, server and connection core

## Summary
**What you get.** `npm run start` (and `npm run netcheck`) starts one Node server on the Wi-Fi. The terminal
prints, in Persian labels, the address for phones, a QR code and a 6-digit code for God's phone; pressing `g`
prints a fresh code. The laptop stays awake while it runs. Underneath: the WebSocket protocol, God pairing and
approval, saved sessions that survive a restart, a server-owned demo timer that every client draws from the
same clock, and the reconnecting client module that every screen will use. No screens yet (S2 builds them).
**What you do.** Approve this plan and the five decisions below. After the build: run `npm run start`, read the
Persian terminal lines, then the laptop keep-awake check (10 min on battery, 10 min on mains, past
display-sleep time).
**Risky.** (1) `caffeinate` on battery is unverified (T5): your check settles it. (2) Persian in Terminal.app
may render poorly (D8): if so, ask for English lines through `/tweak`. (3) Timing tests (backoff, heartbeat)
must use injected clocks, not real waits, or they will be flaky. (4) Browsers on plain HTTP have no
`crypto.randomUUID` (secure context only): command ids must come from `crypto.getRandomValues`.
**Decisions needed (my pick in bold).**
1. Gaps in architecture "Protocol" (it cannot work as written; I do not adapt silently, please approve):
   a. The server only sees `/ws`, so it cannot tell `/` from `/screen` from `/god` for a client without a
      token. **Add `hello.entry: 'player' | 'god' | 'screen'`.** It only picks among views that need no
      privilege (join/netcheck, public, unpaired); a valid token always decides the audience.
   b. No server frame delivers a token after pairing (or after `join` in S8). **Add `session{ token | null }`**
      (`null` = forget the stored token, e.g. it is unknown after a wipe).
   c. The view of a God page that is not paired is undefined. **Add `view.kind = 'unpaired'`** with a status
      (`idle | badCode | pending | rejected | locked`), built by the gateway, not the room.
2. Wrong codes: **10 wrong tries void the code; the terminal says so and `g` makes a new one.**
3. `README.md` language: **English** (shell commands and macOS menu paths read cleanly; not served by the app).
4. TypeScript: **pin 6.0.3**, not the latest 7.1.2, because `typescript-eslint` 8.76.0 needs `<6.1.0`.
5. Until S8 adds the game room, **`npm run start` runs the netcheck room** (same as `npm run netcheck`).

## Prerequisites and traced facts (re-checked 2026-12-17)
- `scripts/check-gate.sh build` → `PASS: gate build`; `scripts/selftest.sh` → `PASS: selftest` (T7).
- Repo at `c8863d4`; no `plans/ACTIVE`, no `package.json`, no `src/`, `tests/`, `content/`. No dependency.
- T1: `node -v` v24.24.0, `npm -v` 11.21.3, global `WebSocket` and `fetch` exist. **New:** Node 24 runs `.ts`
  files directly (type stripping): a two-file test with `import { f } from "./a.ts"` ran and printed `3`, no
  warning. So no `tsx`; the code must use erasable syntax only (no `enum`, `namespace`, parameter properties).
- T2: 8 GiB. T5: `/usr/bin/caffeinate` exists. T6: `ipconfig getifaddr en0` → `192.168.2.100`.
- T10: `offline` flags any `http(s)://` / `ws(s)://` in `src/`, `content/`, `eslint.config.js`,
  `vitest.config.ts`, comments included, unless followed by a local range, `${` or `[`. URLs must be
  built as templates (`` `http://${host}:${port}/god#pair=${code}` ``); no documentation links in comments.
- T13: `.gitignore` covers `node_modules/`, `dist/`, `reports/`, `data/`.
- `strings-static` cannot be armed in S1: it fails when no `fa.json` exists (S2 creates it). S1.sh does its
  "no Persian in `src/`" and "no Latin in `_fa`" checks for S1's files.
- npm (registry checked today), exact pins: `typescript 6.0.3`, `eslint 10.17.0`, `@eslint/js 10.0.1`,
  `typescript-eslint 8.76.0` (peer `typescript >=4.8.4 <6.1.0`), `vitest 5.1.2`, `@types/node 24.19.5`,
  `zod 4.6.7`, `qrcode 1.5.4`, `@types/qrcode 1.5.6`, `ws 8.23.3`, `@types/ws 8.18.2`. Runtime deps: `zod`,
  `qrcode`, `ws`; the rest are dev. `ws` is needed for the server (Node has no WebSocket server); test clients
  use Node's global `WebSocket`. Note for S2: `vitest 5.1.2` accepts `vite ^6.4 || ^7 || ^8`.

**Owned paths:** `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `vitest.config.ts`, `README.md`, `src/protocol/`, `src/server/`, `src/client/shared/net/`, `content/terminal.json`, `tests/protocol/`, `tests/helpers/`

Gate changes: none. `scripts/checks/armed` gains `toolchain` and `offline`; `scripts/checks/S1.sh` is new
(both always allowed).

## Files and interfaces
**Config.** `package.json` (`"type": "module"`, `"engines": {"node": ">=24"}`, exact versions). Scripts:
`typecheck` = `tsc --noEmit`; `lint` = `eslint .`; `test` = `vitest run`; `start` = `node src/server/main.ts`;
`netcheck` = `node src/server/main.ts --room=netcheck`; `build`, `e2e`, `shots` = a stub that prints
"not available until S2" and exits 1. `tsconfig.json`: `strict`, `module`/`moduleResolution` `nodenext`,
`allowImportingTsExtensions`, `noEmit`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `lib` ES2023 + DOM,
`types: ["node"]`, include `src`, `tests`, configs; exclude `tests/helpers/lint-fixtures/`.
`vitest.config.ts`: include `tests/**/*.test.ts`, exclude `tests/helpers/lint-fixtures/`, `tests/e2e/`,
`tests/shots/`; `pool: 'forks'`, at most 2 workers; reporters `default` and `junit` → `reports/vitest.xml`.
**`eslint.config.js`** (A8; untyped `typescript-eslint` `recommended` + `strict`, no type-aware rules):
- ignores `dist/`, `reports/`, `data/`, `node_modules/`, `tests/helpers/lint-fixtures/`.
- Boundaries with `@typescript-eslint/no-restricted-imports` (patterns over relative paths and `src/...`),
  written now for every row of the module table: `src/engine/` imports nothing outside itself; `src/views/`
  engine only; `src/protocol/` engine and views as `import type` only; `src/server/gateway/` engine, views,
  protocol, store, sessions; `src/server/sessions/` protocol; `src/server/store/` and `src/server/timers/`
  engine; `src/server/*` rest anything in `src/` except `src/client/`; `src/client/**` never `src/server/`;
  `src/client/shared/` engine and views as types only; value imports of engine only in `src/client/god/`;
  `src/client/player/`, `public/`, `themes/` no engine at all. Nothing outside `src/client/` imports it.
- `src/engine/**`: `no-restricted-globals` for `Date`, `setTimeout`, `setInterval`, `setImmediate`,
  `queueMicrotask`, `performance`, `crypto`, `fetch`, `WebSocket`, `window`, `document`, `navigator`,
  `localStorage`, `process`; `no-restricted-properties` for `Math.random`; `no-restricted-imports` for
  every `node:*` and bare built-in name (from `node:module` `builtinModules`), `react`, `ws`, `qrcode`.
**`src/protocol/`** (`frames.ts`, `schemas.ts`, `netcheck.ts`): zod schemas, all `.strict()`, for inbound
frames; TS types for both directions.
- Client → server: `hello{ clientId, entry, token?, pairCode? }` (`pairCode` = 6 digits), `command{ id (uuid),
  type, payload, at (string) }`, `pairRequest{}`, `pairDecision{ requestId, allow }`, `ping{ t0 }`.
- Server → client: `view{ v, view, serverNow }` (`v` counts this socket's views), `ack{ id, ok: true } |
  ack{ id, ok: false, refused: { key } }`, `pong{ t0, serverNow }`, `session{ token | null }`.
- Netcheck view types: `{ kind: 'netcheck', audience: 'god' | 'player' | 'public', timer: DemoTimer | null,
  connected: { god, player, public } }`; god adds `step`, `pairRequests: { requestId, since }[]`; public adds
  `address` and `joinQrSvg` (QR of `http://<lan>:<port>/`). `DemoTimer { durationMs, endsAt?,
  pausedRemainingMs?, ended? }`. Unpaired view: `{ kind: 'unpaired', status }`.
- Refusal keys (S2 writes their Persian): `stale`, `notAllowed`, `badCommand`, `noTimer`, `timerRunning`,
  `timerPaused`.
**`src/server/gateway/`** (`room.ts`, `gateway.ts`, `heartbeat.ts`): `Room { stepKey(): string;
viewFor(audience, ctx): unknown; handle(command, env): Ack; storedAck(id): Ack | undefined; runningTimer():
{ endsAt } | null; elapse(env): void }`, `ctx = { connected, pairRequests }`, `env = { now }`. Gateway: first
frame must be a valid `hello` (else close code 4400, no view); one `hello` per socket; any invalid later frame
closes with 4400. Audience: valid God token → god; valid player token → player; unknown token → `session{
null}` then by `entry`; no token → `entry` `screen` public, `player` the room's player/join view, `god`
unpaired (or pairs if `pairCode` matches). `command` from a non-God → `ack refused notAllowed`; duplicate id →
the stored ack, nothing applied; `at !== room.stepKey()` → `refused stale`, nothing applied. After every change,
each socket gets a full `view` only when its JSON differs from the last one sent; a new socket always gets one.
`maxPayload` 64 KB. Heartbeat: WebSocket protocol ping every 10 s; a socket with no pong since the previous
ping is terminated (dropped by 20 s).
**`src/server/sessions/`**: God sessions and player tokens (`crypto.randomBytes(24)` base64url); pairing code
from `crypto.randomInt`, zero-padded, single use, held in memory only (new at start and on `g`); 10 wrong
tries → `locked`; pair requests `{ requestId, since }`, dropped when the asking socket closes; `issuePlayerToken`
(used by tests now, by `join` in S8). Persistence through injected `load`/`save` callbacks.
**`src/server/store/`**: `readJson(path)`, `writeJsonAtomic(path, data)` (temp file + rename) under `DATA_DIR`.
**`src/server/timers/`**: `createTimerService({ now, setTimeout, clearTimeout })` with `arm(endsAt | null,
onFire)`: one timeout at most; `endsAt <= now` fires at once (overdue after a restart).
**`src/server/netcheck/`**: the room. `start` (60 s, only with no running/paused timer, increments `run`),
`pause`, `resume`, `extend` (+15 s, running or paused), internal `elapse` (marks `ended`). `stepKey` =
`run:<n>`. State `{ run, timer, acks (last 500) }` saved to `DATA_DIR/netcheck.json` before the ack is sent.
**`src/server/` rest:** `app.ts` `startServer({ port, host, dataDir, distDir, now, keepAwake, room, out })` →
`{ port, close(), keys(key) }` (tests run it in process); `main.ts` (env `PORT` default 8080, `DATA_DIR`
default `data/`, `DIST_DIR` default `dist/`, `--room`), binds `0.0.0.0`, raw-mode stdin only on a TTY (`g`,
Ctrl+C), SIGINT/SIGTERM close cleanly; `lan.ts` (first non-internal IPv4, `en0` first; none → `127.0.0.1` and
the `noNetwork` line); `qr.ts` (`qrTerminal(url)`, `qrSvg(url)`); `terminal.ts` (loads `content/terminal.json`,
fills `{placeholders}`; each label on its own line, the URL and the code on their own lines; the URL holds the
port, which I read as satisfying D8); `keepawake.ts` (macOS: spawn `caffeinate -dims -w <pid>`, otherwise skip;
failure → `keepAwakeFailed` line); `http/static.ts` (S2 owns it later): `/` → `index.html`, `/god` →
`god.html`, `/screen` → `screen.html`, other paths only inside `DIST_DIR` (no traversal), else 404 with an
empty body; no `dist/` → empty 404 and the `noBuild` line once.
**`src/client/shared/net/`** (browser and Node, no DOM types at import time; everything injectable):
`connect({ url, entry, storage, WebSocket?, now?, timers?, onVisible?, onOnline?, randomBytes? })` →
`{ status, view, offsetMs, subscribe(fn), command(type, payload, at): id, pair(code), requestPair(),
decidePair(requestId, allow), close() }`. Tokens stored per entry (`mafia.token.god`, `mafia.token.player`;
none for `screen`). Reconnect on close with `BACKOFF_MS = [500, 1000, 2000, 3000]` (3 s repeats, reset after a
view arrives); on visible/online: not open → connect now; open → probe ping, no pong in 2 s → reconnect.
`pair(code)` reconnects with `hello{ pairCode }`. Command queue: kept until acked, resent in order after the
first view of a new connection; `stale` acks drop the command. Clock: `clockOffset(samples)` (pure) = median
offset of the 5 lowest-RTT samples; 8 samples 100 ms apart after each connect, then one every 30 s (window of
the last 8); `offset = serverNow - (t0 + t1) / 2`; before samples, from `view.serverNow`. `remainingMs(timer,
offsetMs, now)` works on any `{ endsAt?, pausedRemainingMs? }`. `uuid()` from `getRandomValues`.
**`content/terminal.json`**: keys in the table below. **`README.md`**: start command, reading the address,
macOS firewall (allow incoming connections for `node`), hotspot fallback, `npm run netcheck`, `g` key.

## Tests first (`tests/protocol/`, helpers in `tests/helpers/`)
Helpers: `startTestServer({ now? })` (in-process `startServer`, port 0, `keepAwake: false`, `DATA_DIR` from
`fs.mkdtemp(os.tmpdir())`, asserted to be under the temp dir; `restart()` reuses it); `client(entry, token?)`
over Node `WebSocket` recording every frame; `waitFor(pred, ms)`. Test files: `connection`, `pairing`,
`commands`, `restart`, `net-client`, `heartbeat`, `qr`, `terminal`, `secrecy`, `lint-boundaries` (lint test in
`tests/protocol/`, a protected path; fixtures in `tests/helpers/lint-fixtures/`). Required names (S1.sh checks
each matches a passed case):
- `[A4] audience: no token on screen gets the public view` · `[A4] audience: player token gets the player
  view` · `[A4] audience: God token gets the God view` · `[A4] hello with an audience field is refused`
  (closed 4400, no view) · `[A4] unknown token is cleared` (`session{null}`).
- `[A10] pairing code works once` · `[A10] PIN pairs like the QR code` · `[A10] pairRequest allowed by a paired
  God gives a God token` · `[A10] rejected request gets no token` · `[A10] ten wrong codes lock pairing` ·
  `[A10] g key makes a fresh code only when no God is connected`.
- `[A4] duplicate command applied once, same ack twice` · `[A4] stale at refused, nothing changes` · `[A4]
  command from a player is refused`.
- `[A5] restart keeps God and player tokens` · `[A5] restart resumes the demo timer` · `[A5] timer overdue at
  restart ends at once` · `[A5] timer service fires once at endsAt`.
- `[A4] reconnect backoff 0.5 1 2 3 3 s` (recorded delays from injected timers, real server closes the socket)
  · `[A4] fresh full view after reconnect` · `[A4] queued God commands resent in order, applied once`.
- `[A5] clock offset: server 5 s ahead, remaining within 50 ms` (injected server `now`) · `[A5] clockOffset
  takes the median of the 5 lowest-RTT samples`.
- `[A4] silent socket dropped within 25 s` (heartbeat unit with fake timers).
- `[A6] qrcode renders terminal text and SVG offline` (`fetch` and `WebSocket` replaced by throwing functions).
- `[D8] terminal prints address, QR and code with labels from content/terminal.json`.
- `[A8] lint: engine fixture with node:fs import fails` · `[A8] lint: engine fixture with Date.now fails` ·
  `[A8] lint: engine fixture with Math.random fails` · `[A8] lint: clean engine fixture passes` · `[A8] lint:
  client importing server fails` (ESLint API `lintText` with `filePath` set as if under `src/`).
- `[SECRECY:public] public frames never hold a pairing code, token or pair request` and `[SECRECY:player]
  player frames never hold a pairing code, token or pair request`: record every frame of a public and a player
  socket through pairing by code, a wrong code, `pairRequest` + allow, `g`, and timer commands; assert no frame
  contains any code issued, any token string, or the keys `pairRequests`, `token`, `step`.

## `scripts/checks/S1.sh`
`set -uo pipefail`, repo root, `. scripts/env.sh`, collect failures, exit 1 on any:
1. `package.json` has scripts `typecheck lint test build start netcheck e2e shots`; every dependency version is
   exact (no `^`, `~`, `*`, `latest`).
2. No Persian letter (strings-static regex) in any file under `src/`.
3. `content/terminal.json` is valid JSON, holds every key in the table below, and no `_fa` value has a Latin
   letter after removing `{placeholders}`.
4. Every required test name above matches a passed `<testcase>` in `reports/vitest.xml`.
5. Smoke: temp `DATA_DIR`; temp `DIST_DIR` with `index.html`, `god.html`, `screen.html` holding distinct markers;
   a free port; `node src/server/main.ts` in the background (stdin `/dev/null`). Within 10 s stdout shows the
   `address_fa`, `godQr_fa`, `godPin_fa` labels, a `http://…:<port>` line and a line of exactly 6 digits.
   `curl` `/`, `/god`, `/screen` return their markers; `curl --path-as-is /../package.json` → 404. A Node
   one-off client: `hello{entry:'screen'}` gets a `view` frame within 3 s; `hello` with `audience` is closed
   with no view. On macOS `pgrep -f "caffeinate -dims -w <pid>"` finds it. SIGTERM: server exits within 5 s and
   the `caffeinate` process is gone within 5 s. `data/` is not created by the smoke. Temp dirs removed.
The build is not run: it is a stub until S2.

## Persian strings (`content/terminal.json`, all shown in the laptop terminal)
| Key | Persian text | Shown |
|---|---|---|
| `started_fa` | سرور بازی روشن شد. | first line at start |
| `modeNetcheck_fa` | حالت تست شبکه: فقط یه تایمر آزمایشی، بدون بازی. | at start, netcheck room |
| `address_fa` | آدرس بازی؛ روی گوشی‌ها همینو باز کنید: | above the URL |
| `godQr_fa` | خدا، این کد رو با دوربین گوشیت اسکن کن: | above the QR |
| `godPin_fa` | یا این کد شش‌رقمی رو توی صفحهٔ خدا بزن: | above the 6-digit code |
| `pinOnce_fa` | این کد فقط یه بار کار می‌کنه. | below the code |
| `newCodeKey_fa` | اگه گوشی خدا از دست رفت، کلید {key} رو بزن تا کد تازه بیاد. | at start; `{key}` = g |
| `newCode_fa` | کد تازهٔ خدا: | after `g`, above QR and code |
| `godPaired_fa` | یه گوشی به‌عنوان خدا وصل شد. | when a device pairs |
| `godStillConnected_fa` | یه گوشی خدا هنوز وصله؛ گوشی تازه رو از همون تأیید کن. | `g` while a God is connected |
| `codeLocked_fa` | کد خدا چند بار اشتباه زده شد و باطل شد. برای کد تازه کلید {key} رو بزن. | 10th wrong code |
| `noBuild_fa` | صفحه‌ها هنوز ساخته نشدن. اول این دستور رو اجرا کن: | no `dist/`; next line `npm run build` |
| `noNetwork_fa` | لپ‌تاپ به هیچ شبکه‌ای وصل نیست. وای‌فای رو وصل کن یا هات‌اسپات گوشی رو روشن کن، بعد سرور رو دوباره اجرا کن. | no LAN address |
| `portBusy_fa` | پورت {port} دست یه برنامهٔ دیگه‌ست. اونو ببند، یا سرور رو با یه پورت دیگه اجرا کن. | port in use, then exit 1 |
| `keepAwake_fa` | تا سرور روشنه، لپ‌تاپ و صفحه‌ش نمی‌خوابن. | caffeinate started |
| `keepAwakeFailed_fa` | نتونستم لپ‌تاپ رو بیدار نگه دارم؛ خواب خودکار رو از تنظیمات خاموش کن. | caffeinate failed |
| `sessionsReset_fa` | فایل اتصال‌های قبلی خراب بود؛ همه باید دوباره وصل بشن. | unreadable `sessions.json` |
| `quit_fa` | برای خاموش کردن سرور، {keys} رو بزن. | at start; `{keys}` = Ctrl+C |
| `stopped_fa` | سرور خاموش شد. شب خوش! | on exit |

## Reported, not adapted
- Decisions 1a to 1c extend architecture "Protocol"; the architecture should be amended to match when you
  approve (S1 cannot edit it).
- `scripts/protected-paths` does not list `tests/helpers/`, so `/tweak` could edit the lint fixtures and test
  helpers. Minor; the lint test itself sits in protected `tests/protocol/`.
- T3 lists `vitest 5.1.2` but not that the latest TypeScript (7.1.2) breaks `typescript-eslint`; pinned 6.0.3.
