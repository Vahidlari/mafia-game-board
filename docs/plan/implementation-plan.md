**Latest implemented step:** S25
**Latest completed wave:** W19
**Status:** Approved 2026-12-17

# Mafia Nights: implementation plan

Written by `/derive-plan` on 2026-12-17 from the approved `docs/design/ux-spec.md` (UX#),
`docs/design/rules.md` (R#), `docs/architecture/architecture.md` (A#), `docs/plan/master-plan.md`, the spec
(`Mafia Nights companion app implementation spec.md`) and the gate in `scripts/`. Readers are agents that saw
no conversation: every step below says what to read, what to build, and how it is judged.

Precedence: `rules.md` wins on game rules, `ux-spec.md` on behaviour and looks, `architecture.md` on technical
matters, then this plan, then the spec. If this plan contradicts any of them, stop and report it.

Progress lines (lines 1 and 2) are updated by `/build-step` only: "Latest implemented step" names the last step
whose `plans/<id>/verification.md` was committed; "Latest completed wave" names the last wave whose steps are all
verified.

## Deadline and cut order

**Dates** (confirmed by the user on 2026-12-17 at approval):
- **Trial game:** 2027-01-15, a full game with the group on theme B.
- **First real game night:** 2027-01-22 or later.

**Must have for the trial (S1 to S14):** phones on the Wi-Fi, the full rules engine, secrecy, lobby to end of
game on theme B, all Persian content. S12 (emblem art) is wanted but falls back to the styled card if late.

**After the trial, before the real night (S15 to S18):** themes A and C, recap and history, motion polish.

**Cut order** (first to go first). A cut step moves after the real night; it is not deleted from the plan.
1. Session history list (S17, the history half).
2. Recap timeline (S17, the recap half; the end screen still reveals every role, R34).
3. Extra animation (S18; the motion in S10, S11, S14 stays: role card, card flip, ≤ 4 s scenes).
4. Theme C (S16).
5. Theme A (S15). The game is then theme B only; the theme picker shows B alone.
6. Emblem art (S12). Roles and cards show the styled fallback card with the role name.

Never cut: anything in a `core` step, secrecy, reconnect, undo, Persian-only screens.

**Checkpoints** (the orchestrator compares on each `/build-step` start and tells the user):
- 2026-12-24: M1 human check done (S1, S2).
- 2027-01-04: S3 to S8 verified.
- 2027-01-09: S9 to S12 verified. If S11 is not verified by then, S12 and S15 to S18 move after the trial.
- 2027-01-14: S13, S14 verified and the M4 human check done. If not, the trial moves; the core is not trimmed.

## Traced facts

Checked on 2026-12-17 in this repository and on this Mac. A step that relies on one re-checks it first.

### T1 — Node 24 and npm are installed
`node -v` → `v24.24.0`, `npm -v` → `11.21.3`, found through `scripts/env.sh`
(`/opt/homebrew/opt/node@24/bin`). Node 24 has a global `WebSocket` and `fetch` (`node -e` printed
`function function`), so Node-side tests can open real WebSocket clients without a library.

### T2 — Machine limits
`sysctl hw.memsize` → 8 GiB; `df -h /` → 20 GiB free. macOS 26.5.2. One browser and one heavy job at a time.

### T3 — Playwright browsers are not installed
`~/Library/Caches/ms-playwright` does not exist. S2 installs Chromium and WebKit (master plan approved about
1 GB, estimate). npm registry reachable at planning time (`npm view @playwright/test version` → `1.66.0`,
`vitest` → `5.1.2`, `react` → `19.3.1`). Versions are pinned by the step that installs them.

### T4 — Tools for the keep-awake video
`ffmpeg` is absent; `/usr/bin/swift` and `/usr/bin/avconvert` exist (Command Line Tools installed). A tiny silent
H.264 MP4 can be produced locally with a Swift AVAssetWriter script. **Unverified** that such a file plays muted,
inline and looped on iPhone Safari and Android Chrome over plain HTTP (architecture unverified fact 1).

### T5 — `caffeinate` exists
`/usr/bin/caffeinate`. **Unverified** that `caffeinate -dims -w <pid>` keeps this Mac and its display awake on
battery and on mains (architecture unverified fact 7); S1's human check settles it.

### T6 — LAN address now
`ipconfig getifaddr en0` → `192.168.2.100`. **Unverified** that the router lets phones reach the laptop
(client isolation, architecture unverified fact 9); S2's human check settles it, with the hotspot fallback.

### T7 — The gate as built
- `scripts/verify.sh <id>` runs the armed checks in the order integrity, toolchain, screenshots,
  strings-static, strings-rendered, offline, rules-coverage, secrecy, then `scripts/checks/<id>.sh`, which
  must exist.
- Armed = `scripts/checks/armed` now ∪ at the base commit (a removed line still runs).
- `integrity.mjs`:
  - fails on a change outside the owned paths listed in `plans/ACTIVE`; always allowed: `plans/<id>/`,
    `scripts/checks/<id>.sh`, `scripts/checks/armed`, `docs/plan/implementation-plan.md`;
  - fails on any change under `scripts/` or to `.claude/settings.json` that is not listed under
    `**Gate changes:**` in `plans/<id>/plan.md` at the base commit;
  - fails when a check named on the step's `**Arms:**` line is not in `scripts/checks/armed`. That line must
    hold check names only.
- `scripts/selftest.sh` → `PASS: selftest` on 2026-12-17.

### T8 — What the string checks accept
`strings-static.mjs` treats **every** file whose basename is `fa.json` as a string file (all values must be
free of Latin letters after removing `{placeholders}`), treats `content/**/*.json` keys ending in `_fa` the same
way, and fails on any Persian letter in any other product source file. Files under `tests/`, `e2e/`,
`fixtures/`, `docs/`, `scripts/`, `plans/`, and `package*.json`/`tsconfig*.json` are not product source
(`lib.mjs` `NOT_PRODUCT`, `TEST_FILE`). So Persian fixture names in `tests/` are fine; Persian in an SVG under
`assets/` is not scanned (the `.svg` extension is not in `CODE`), which is why S16 must not put text in SVGs.

### T9 — What `strings-rendered` reads
`strings-rendered.mjs` only reads `plans/<id>/shots/visible-text.json`; the screenshot runner decides what to
leave out (elements with `data-latin`). The check fails on any Latin letter. Today its header names only
`data-latin="address"`; architecture requires S2 to extend the header to `data-latin="name"` as a listed gate
change. The verifier must confirm the runner leaves out only `data-latin` elements.

### T10 — What `offline` and `screenshots` demand
- `offline.mjs` fails on any `http(s)://` or `ws(s)://` address in product source except local ranges,
  `www.w3.org`, a `${` template or a `[` (so even a URL in a code comment fails). It scans built files in
  `dist/` for loading patterns only.
- Once `screenshots` is armed, `offline` also needs `plans/<id>/shots/external-requests.json`.
- `screenshots.mjs` needs `npm run shots` to write a non-empty `<view>-<size>[-<state>].png` for each of
  `player`, `god`, `public` × `phone`, `tv` (`scripts/checks/config.json`). Every UI step must keep all six.

### T11 — How rule and secrecy tests are counted
`rules-coverage.mjs` reads every JUnit XML in `reports/` and needs, for every `R#` on the `**Rules:**` line of
the active step and of every step with a `plans/<id>/verification.md`, a passed test case whose
`classname + name` contains `[R#]`. `secrecy.mjs` needs passed cases containing `[SECRECY:player]` and
`[SECRECY:public]`. A skipped case counts as failing.

### T12 — Fonts are in the repo with licences
`docs/design/mockups/fonts/` holds `Vazirmatn.woff2`, `Lalezar.woff2`, `aref-ruqaa-arabic-{400,700}-normal.woff2`,
`markazi-text-arabic-{400,700}-normal.woff2` and four `OFL-*.txt` licence files.

### T13 — Ignored runtime paths
`.gitignore` ignores `node_modules/`, `dist/`, `reports/`, `data/`, `plans/ACTIVE`, `plans/.gate-*`,
`plans/*/shots/`. Tests must write game data under a temporary `DATA_DIR`, never `data/`.

### T14 — Architecture facts still unverified
The ten items in architecture "Unverified facts" are settled by: 1, 2, 3, 9 → S2 human check (3 again in S14);
4 → S8 test with a measured time; 5 → S10 human check; 6 → S1 test; 7 → S1 human check; 8 → S10 and S14
human checks (WebKit shots against real iPhones); 10 is a judgment and is not tested.

## Design decisions

### D1 — Order: phones, then the whole engine, then screens; theme B first
M1 proves the network and reconnect on real phones. M2 builds the complete rules engine (S3 to S7) before any
game screen, then wires the server and the lobby-to-role-card screens so the milestone ends on phones. M3 and
M4 add night and day screens. Themes A and C come after the trial.
**Rejected:** feature slices per spec 11 (engine and screens together per milestone): rule bugs would surface
late, inside UI steps run by a cheaper model.

### D2 — Theme B is the only theme before the trial
B «کاشی و ستاره» is the pre-selected theme of the first game (UX13). S10, S11 and S14 build B's player and public
layouts; the God console is one layout for all themes (UX10). S2 defines all three token sets so the God console
already re-skins. Until S15/S16 land, the theme picker offers A and C greyed with a short Persian "coming soon"
label.
**Rejected:** building each screen in all three themes at once (triples UI work before the trial).

### D3 — Four sequential engine steps
S3 foundation (types for every event and command in the architecture, role data, `decide`/`evolve`/`fold`,
lobby, setup, seating, dealing, introduction night, `winCheck`), S4 night, S6 day, S7 last-move cards (draw and
every card effect, including their night effects). Each owns all of `src/engine/` and `tests/engine/` in turn.
**Rejected:** one engine step (too large to verify rule by rule); night and day in parallel (they share types,
and R19, R25, R27 cross both).

### D4 — Rules that span engine and views are listed twice
R1, R3 and R31 appear on an engine step (their engine examples) and on S8 (their "what a screen receives"
examples). R25 appears on S4 (night examples: targets, fake wake) and S6 (day examples). The step's In scope
says which examples it owns; each step writes `[R#]` tests only for its own examples.
**Rejected:** assigning such a rule only to its last step (the earlier step would build untested behaviour).

### D5 — The connection spike stays as a network check mode
S1 builds the real gateway, protocol, sessions, pairing and timer service around a small `Room` interface
(`viewFor(audience)`, `decide(command)`). S1 adds a throwaway-sized `netcheck` room (a demo timer God can start,
pause and extend, and a count of connected devices); S8 adds the game room. `npm run netcheck` keeps working
afterwards, so the owner can test a new Wi-Fi before a game night.
**Rejected:** a separate prototype project (proves nothing about the real code); waiting for the engine before
touching phones (the biggest risk found last).

### D6 — Client sync code is core tier and lives in `src/client/shared/net/`
Connection, reconnect with backoff, clock offset, the God command queue and resend are built in S1 and tested in
Node against the real server. UI steps use it and do not change it; a needed change goes through a core step or
is reported as `BLOCKED:`.
**Rejected:** building them inside the UI shell (S2), where a standard-tier agent would own sync.

### D7 — One string file, so steps that add UI strings run one at a time
`src/client/fa.json` is the only UI string file (architecture). Every UI step edits it, so UI steps are never in
the same wave. Parallel waves pair a UI or engine step only with a step that owns other files (content S5, art
S12).
**Rejected:** one `fa.json` per folder (the check would allow it, but it departs from the architecture and makes
duplicate keys likely).

### D8 — Terminal lines are Persian, from `content/terminal.json`
The terminal is read by the owner, so its labels are Persian like every other text, kept in a content file
(`_fa` keys) because Persian may not appear in server code (T8). Each label sits on its own short line; the
address, the port and the PIN sit on separate lines in Latin characters, so a terminal with weak right-to-left
support stays readable. If Terminal.app renders them badly at S1's human check, the user may ask for English
terminal lines through `/tweak`.
**Rejected:** English terminal text (breaks "all user-facing text is Persian" without the user's say-so).

### D9 — Screenshot runner and fixtures
S2 writes the runner (`tests/shots/`, `npm run shots`) and the fixture format: `tests/fixtures/games/<name>.json`
holds `{ events, clock, seed }` that the server loads from a temporary `DATA_DIR`. Each later UI step adds its
own named states (fixture plus route plus actions) to `tests/shots/states/` and keeps all six base images. The
runner aborts and records every request not to the test server, uses one browser at a time, and leaves out of
`visible-text.json` only elements carrying a `data-latin` attribute.
**Rejected:** screenshots from a live scripted run each time (slow on 8 GB, flaky timing).

### D10 — Persian content is one core step, run beside the night engine
S5 writes `content/roles.json`, `cards.json`, `narration.json`, `glossary.json` with Opus (`implementer-core`):
every rule text must match `rules.md`. It needs only the role and card ids from S3 and defines the narration
keys that the screens use. It runs in wave W4 next to S4 (disjoint paths).
**Rejected:** each UI step writing its own content (inconsistent voice, Sonnet writing Persian prose).

### D11 — Vote input is counters only
God enters a number of raised hands per player (R21, R22). The optional spec 6A mode of tapping each voter's
name is not built.
**Rejected:** name tapping (more taps for God during the busiest moment; nothing in the rules needs it).

### D12 — Each UI step ships with Playwright e2e on Chromium and WebKit, one browser at a time
`npm run e2e` runs `tests/e2e/` with one worker. Step checks run only that step's specs (`--grep @S<n>`), so
a verify run stays within memory and time.
**Rejected:** e2e inside `npm test` (memory, architecture A9).

### D13 — Milestone ends are the only device checks that block
Every step lists a human check, but only the last step of a milestone requires it done (or waived by the user)
before the next milestone starts. Other steps' device checks may be batched into the milestone check.
**Rejected:** a device session after every step (costs the user an evening each time).

## Step matrix

Gate column: the on-disk condition a dependent step checks before it starts. `V(Sn)` means
`plans/Sn/verification.md` exists and contains a line `**Verifier:** PASS`. `H(Sn)` means it also contains
`**Human check:** done` or `**Human check:** waived`. Steps in one wave may run in parallel only with the
user's approval at `/build-step` (at most two, worktrees, see Global rules).

| Step | Name | Milestone | Wave | Depends on | Tier | Owned paths | Gate for dependents |
|---|---|---|---|---|---|---|---|
| S1 | Toolchain, server and connection core | M1 | W1 | — | core | `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `vitest.config.ts`, `README.md`, `src/protocol/`, `src/server/`, `src/client/shared/net/`, `content/terminal.json`, `tests/protocol/`, `tests/helpers/` | V(S1) |
| S2 | Client shell, network check screens, browser tooling | M1 | W2 | S1 | standard | `package.json`, `package-lock.json`, `vite.config.ts`, `playwright.config.ts`, `src/client/` except `src/client/shared/net/`, `src/server/http/`, `assets/fonts/`, `assets/keepawake.mp4`, `tests/shots/`, `tests/e2e/`, `tests/fixtures/games/`, `scripts/checks/global/strings-rendered.mjs` | H(S2) |
| S3 | Engine foundation: state, setup, seating, dealing | M2 | W3 | S2 | core | `src/engine/`, `tests/engine/`, `tests/fixtures/` | V(S3) |
| S4 | Night engine | M2 | W4 | S3 | core | `src/engine/`, `tests/engine/`, `tests/fixtures/` | V(S4) |
| S5 | Persian content | M2 | W4 | S3 | core | `content/` except `content/terminal.json`, `tests/content/` | V(S5) |
| S6 | Day engine | M2 | W5 | S4 | core | `src/engine/`, `tests/engine/`, `tests/fixtures/` | V(S6) |
| S7 | Last-move card engine | M2 | W6 | S6 | core | `src/engine/`, `tests/engine/`, `tests/fixtures/` | V(S7) |
| S8 | Server wiring, views and secrecy | M2 | W7 | S7 | core | `src/views/`, `src/protocol/`, `src/server/`, `src/client/shared/net/`, `tests/views/`, `tests/protocol/`, `tests/helpers/`, `tests/fixtures/`, `tests/shots/`, `package.json`, `package-lock.json` | V(S8) |
| S9 | God console: pairing, lobby, setup, seating, dealing | M2 | W8 | S5, S8 | standard | `src/client/god/`, `src/client/shared/` except `net/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/` | V(S9) |
| S10 | Player and public: join, lobby, role card (theme B) | M2 | W9 | S9 | standard | `src/client/player/`, `src/client/public/`, `src/client/themes/b/`, `src/client/shared/` except `net/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/` | H(S10) |
| S11 | Night and morning screens | M3 | W10 | S10 | standard | `src/client/god/`, `src/client/player/`, `src/client/public/`, `src/client/themes/b/`, `src/client/shared/` except `net/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/` | V(S11) |
| S12 | Emblems, card backs and avatars | M3 | W10 | S10 | standard | `assets/emblems/`, `assets/cardbacks/`, `assets/avatars/`, `assets/manifest.json`, `tests/assets/` | H(S12) |
| S13 | God day console | M4 | W11 | S11, S12 | standard | `src/client/god/`, `src/client/shared/` except `net/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/` | V(S13) |
| S19 | Day and night number in the views | M4 | W11b | S13 | core | `src/views/`, `src/protocol/`, `tests/views/`, `tests/protocol/` | V(S19) |
| S20 | Public view: last-move card only on the day it was published | M4 | W11c | S19 | core | `src/views/`, `tests/views/` | V(S20) |
| S14 | Player and public day, cards and end (theme B) | M4 | W12 | S13, S19, S20 | standard | `src/client/player/`, `src/client/public/`, `src/client/themes/b/`, `src/client/shared/` except `net/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/` | H(S14) |
| S15 | Theme A layouts | M5 | W13 | S14 | standard | `src/client/themes/a/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `src/client/player/PlayerApp.tsx`, `src/client/public/PublicApp.tsx`, `src/client/god/themes.ts` | V(S15) |
| S21 | Remote review: recorded game and review page | M5 | W13b | S15 | standard | `playwright.review.config.ts`, `tests/review/`, `scripts/review/`, `content/review.json`, `package.json`, `package-lock.json`, `README.md` | V(S21) |
| S22 | Challenges: one per player per round, any time in the speaking stage | M4 | W13c | S14, S15 | core | `src/engine/`, `tests/engine/`, `tests/fixtures/`, `src/views/`, `tests/views/`, `tests/protocol/`, `docs/design/rules.md`, `tests/e2e/`, `tests/shots/`, and, only to fix a defect that the new no-current-speaker e2e test finds, `src/client/god/`, `src/client/player/`, `src/client/public/`, `src/client/themes/` | V(S22) |
| S16 | Theme C layouts | M5 | W14 | S15 | standard | `src/client/themes/c/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `src/client/player/PlayerApp.tsx`, `src/client/public/PublicApp.tsx`, `src/client/god/themes.ts`, `tests/review/game.spec.ts` | H(S16) |
| S17 | Recap and session history | M6 | W15 | S14 | core | `src/engine/recap.ts`, `tests/engine/recap/`, `src/views/`, `src/server/store/`, `src/client/god/`, `src/client/player/`, `src/client/public/`, `src/client/themes/`, `src/client/fa.json`, `content/narration.json`, `tests/views/`, `tests/protocol/`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`, `src/server/game/room.ts` | V(S17) |
| S18 | Motion and finish | M6 | W16 | S16, S17 | standard | `src/client/` except `src/client/shared/net/`, `README.md`, `tests/e2e/`, `tests/shots/` | H(S18) |
| S23 | God reveals the full recap after the end | M6 | W17 | S17 | core | `src/engine/`, `tests/engine/`, `tests/fixtures/`, `src/views/`, `tests/views/`, `src/protocol/`, `tests/protocol/`, `src/server/game/room.ts`, `src/server/store/`, `docs/design/rules.md`, `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `src/client/themes/recap/rows.ts`, `src/client/themes/recap/recap.css`, `docs/architecture/architecture.md` | V(S23) |
| S24 | Role portraits on the role card and God's show-role sheet | M6 | W18 | S16, S18 | standard | `assets/portraits/`, `assets/manifest.json`, `tests/assets/`, `src/client/shared/art.ts`, `src/client/shared/ui/`, `src/client/themes/`, `src/client/god/`, `src/client/player/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `docs/design/ux-spec.md` | V(S24) |
| S25 | Record physical last-move cards | M6 | W19 | S24 | core | `src/engine/`, `tests/engine/`, `tests/fixtures/`, `src/protocol/`, `tests/protocol/`, `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/` | V(S25) |
| S26 | Confirm the night shot | M6 | W20 | S25 | standard | `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/` | V(S26) |
| S27 | Removing and deleting players | M6 | W21 | S26 | standard | `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/` | V(S27) |
| S28 | Terminal lists every address | M6 | W22 | S24 | standard | `src/server/app.ts`, `src/server/terminal.ts`, `content/terminal.json`, `tests/protocol/terminal.test.ts`, `README.md` | V(S28) |

"Except" entries are not prefixes the gate understands: `plans/ACTIVE` lists the allowed prefixes (for example
`src/client/god/`, `src/client/shared/ui/`), and the verifier fails a step that changed an excepted path.

## Step S1 — Toolchain, server and connection core
**Milestone:** M1 — Phones on the Wi-Fi
**Tier:** core
**Rules:** —
**UX:** UX7
**Owned paths:** `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `vitest.config.ts`, `README.md`, `src/protocol/`, `src/server/`, `src/client/shared/net/`, `content/terminal.json`, `tests/protocol/`, `tests/helpers/`
**Arms:** toolchain, offline
**Goal.** One command starts a server on the LAN that phones and the laptop reach over plain HTTP and one
WebSocket each; God pairs by QR or PIN; a server-owned demo timer stays in step on every client; dropped and
locked clients come back on their own. Everything later is built on this code.
**In scope.**
- npm project: TypeScript (strict), ESLint flat config with typescript-eslint, `no-restricted-imports` for the
  module table in architecture "Module layout" (rules written now for folders that do not exist yet), and in
  `src/engine/` a ban on `Date`, `Math.random`, `setTimeout`, `setInterval` and Node or DOM imports. Vitest
  with the JUnit reporter to `reports/vitest.xml`. Scripts `typecheck`, `lint`, `test`, `build`, `start`,
  `netcheck` (`build`, `e2e`, `shots` may be stubs that exit non-zero with a clear message until S2).
- `src/protocol/`: frame types and zod schemas for every client → server frame in architecture "Protocol"
  (`hello`, `join`, `command`, `pairRequest`, `pairDecision`, `ping`) and server → client frames (`view`, `ack`,
  `pong`). `command.at` addresses a step; a mismatch is refused with `stale`.
- `src/server/`: `main.ts` (bind all interfaces, port from `PORT`, default 8080), HTTP static serving of
  `dist/` with `/`, `/god`, `/screen` mapped to their HTML entries, `/ws` gateway with audience bound by token
  only, the `Room` interface (D5), duplicate command ids answered from stored acks, server ping every 10 s and
  dropping silent sockets, `sessions/` (God tokens, player tokens, `data/sessions.json`), pairing per A10 (one-time
  code in a QR URL `/god#pair=<code>` and the same secret as a 6-digit PIN; `pairRequest` approved by a paired
  God; the `g` key prints a fresh code when no God is connected), `timers/` (one `setTimeout` for the running
  timer, internal command on expiry, re-arm from state after restart, ends at once if overdue), LAN address
  detection, terminal output (QR as text through the npm `qrcode` package, address, PIN; labels from
  `content/terminal.json`, D8), `caffeinate -dims -w <pid>` on macOS, `DATA_DIR` (default `data/`).
- The `netcheck` room: demo timer (start 60 s, pause, resume, +15 s) commanded by God, connected-device count
  per audience, nothing else.
- `src/client/shared/net/`: browser-and-Node connection module: `hello` with stored token, reconnect on close,
  on `visibilitychange` to visible and on `online` with backoff 0.5, 1, 2, then 3 s repeating; full view on
  every connect; clock offset = median of the 5 lowest-RTT of the samples taken after connect, then one sample
  every 30 s; God command queue kept until acked and resent in order after reconnect; `remainingMs(timer,
  offset)`.
- `README.md`: one command to start, how to read the address, how to allow the port through the macOS firewall,
  the hotspot fallback, `npm run netcheck`. Persian or English is the user's choice at plan approval; it is not
  served by the app.
**Out of scope.** Any game rule or engine code; browser UI (S2); profiles, join and avatar upload (S8).
**Mandatory reading.** `CLAUDE.md`; architecture sections "Components", "Data flow", "Module layout",
"Protocol", "Timers", "Persistence and undo" (sessions only), "Test strategy" (gate contract), A4, A5, A8, A9,
A10, A11; ux-spec UX7; this plan T1, T2, T5, T7, T10, T13, D5, D6, D8.
**Tasks.**
1. Write `tests/protocol/` first: real server on a random port with a temporary `DATA_DIR`, real Node
   `WebSocket` clients. Name connection tests `[A4] …`.
2. Build the toolchain and server; arm `toolchain` and `offline`; write `scripts/checks/S1.sh` (runs
   `npm run build` if defined beyond the stub, and `node` smoke: start the server, fetch `/`, connect `/ws`, stop).
3. Write `content/terminal.json` labels (Persian, `_fa` keys) in the plan's string table.
**Acceptance.**
- [ ] `npm run typecheck`, `npm run lint`, `npm test` pass and `reports/vitest.xml` holds passed cases.
- [ ] ESLint fails on a fixture file under `tests/helpers/lint-fixtures/` that imports `node:fs` or calls
  `Date.now()` as if it were in `src/engine/` (tested by running ESLint on it with the engine rules).
- [ ] A client whose `hello` carries no token on `/screen` gets a public view; a player token gets a player view;
  a God token gets a God view; a client cannot name its own audience (a `hello` with an `audience` field is
  refused by the schema).
- [ ] The pairing code works once: a second use is refused; the PIN pairs as the code does; `pairRequest` from a
  new device reaches a paired God and an `allow` gives the new device a God token.
- [ ] A command sent twice with the same id is applied once and both sends get the same ack; a command with a
  stale `at` gets `refused{stale}` and changes nothing.
- [ ] After the server is stopped and restarted with the same `DATA_DIR`, the God and player tokens still work
  and a running demo timer resumes with the right remaining time (or ends at once if it ran out meanwhile).
- [ ] The net module, driven in Node: after the socket is closed by the server it reconnects with the backoff
  sequence (fake timers) and receives a fresh full view; queued God commands are resent in order and applied
  once.
- [ ] Clock offset test: with an injected server clock 5 s ahead, the computed remaining time of a timer is
  within 50 ms of the truth.
- [ ] A socket that does not answer pings is dropped within 25 s (fake timers).
- [ ] `qrcode` renders the pairing URL to terminal text and to SVG in a test with `fetch` replaced by a function
  that throws.
- [ ] `npm run start` prints the address, the QR and the PIN with labels from `content/terminal.json`; no Persian
  string appears in `src/`.
**Verification.** `scripts/verify.sh S1` (integrity, toolchain, offline, `scripts/checks/S1.sh`).
**Human check.** On the laptop: `npm run start`; the terminal shows the address, QR and PIN and the labels read
correctly. Unplug power, leave the laptop untouched 10 minutes past its display-sleep time: screen still on
(T5). Plug in, repeat for 10 minutes. Phones come in S2.

## Step S2 — Client shell, network check screens, browser tooling
**Milestone:** M1 — Phones on the Wi-Fi
**Tier:** standard
**Rules:** —
**UX:** UX7, UX9, UX10, UX12
**Owned paths:** `package.json`, `package-lock.json`, `vite.config.ts`, `playwright.config.ts`, `src/client/` (not `src/client/shared/net/`), `src/server/http/`, `assets/fonts/`, `assets/keepawake.mp4`, `tests/shots/`, `tests/e2e/`, `tests/fixtures/games/`, `scripts/checks/global/strings-rendered.mjs`
**Arms:** screenshots, strings-static, strings-rendered
**Goal.** The three browser views exist as real React shells in Persian, right to left, with the theme tokens
and fonts, and show the network check: phones show a synced timer, God starts it, the laptop shows the QR, the
address and who is connected. The screenshot and e2e tooling the later steps rely on is in place.
**In scope.**
- Vite + React 19 build with three entries (`index.html` player, `god.html`, `screen.html`) under
  `src/client/`; `npm run build` to `dist/`; the server mapping in `src/server/http/` if S1 needs adjusting.
- Shared shell: view store via `useSyncExternalStore` over the S1 net module; `t(key, params)` over
  `src/client/fa.json`; `toFaDigits()` in `shared/format.ts`; `<html lang="fa" dir="rtl">`, logical CSS only;
  `<bdi>` with `unicode-bidi: isolate` and `data-latin="name"` for player names; the address box `dir="ltr"`
  `data-latin="address"` with its Persian label (UX9).
- Tokens for themes A, B and C exactly as the ux-spec "Design tokens" table, as CSS custom properties on
  `<html data-theme>`; shared spacing, touch targets, God primary button 62 px; fonts copied from
  `docs/design/mockups/fonts/` to `assets/fonts/` with their OFL files, loaded with `@font-face`.
- Keep-awake (A11): `assets/keepawake.mp4` produced locally (T4: Swift AVAssetWriter, black frames, no audio
  track, about 1 s); started muted, inline, looping on the first tap; restarted on `visibilitychange`. No
  NoSleep.js package.
- Network check screens rendered when `view.kind === 'netcheck'`: player (connection state dot, large synced
  timer in theme B ring style with last-10-s colour), God (pair by `#pair=` from the QR or by typing the PIN;
  start, pause, +15 s for the demo timer; allow or reject a pairing request), public (QR SVG, address box,
  connected count per audience, the timer).
- Playwright with Chromium and WebKit installed (`npx playwright install chromium webkit`), `workers: 1`, JUnit
  to `reports/e2e.xml`; `npm run e2e`.
- `npm run shots` per D9 and architecture "Gate contract": six base images of the netcheck screens plus states,
  `visible-text.json`, `external-requests.json`.
- **Gate change** (list under `**Gate changes:**` in `plans/S2/plan.md`): the header comment of
  `scripts/checks/global/strings-rendered.mjs` names `data-latin="name"` as well as `"address"` (architecture
  "Gate contract"); no logic change.
- No `<audio>`, `AudioContext` or sound file anywhere (UX12).
**Out of scope.** Any game screen; profiles and join; theme-specific layouts beyond the netcheck screens.
**Mandatory reading.** `CLAUDE.md`; ux-spec "Goals", "Visual direction", "Design tokens", "Typography",
"Motion", UX7, UX9, UX10, UX12; mockup `docs/design/mockups/b-tile.html`; architecture "Client", "Test strategy"
(gate contract, `npm run shots`), A7, A11; this plan T3, T4, T8 to T10, D6, D9, D12.
**Tasks.**
1. Plan the string table (all netcheck labels, the address label, "coming soon"), then the e2e specs tagged
   `@S2`.
2. Build the shell, tokens, fonts, keep-awake, netcheck screens; produce the video.
3. Install Playwright browsers, write the runner and states; `scripts/checks/S2.sh` runs
   `npm run build && npm run e2e -- --grep @S2`.
**Acceptance.**
- [ ] `scripts/verify.sh S2` passes with `screenshots`, `strings-static`, `strings-rendered` armed: six base
  images exist and `visible-text.json` has no Latin letter outside `data-latin` elements.
- [ ] e2e (Chromium and WebKit): God pairs with the PIN, starts the demo timer; the player page and public page
  show remaining times within 300 ms of each other (read from the DOM); after the player page's socket is closed
  by the test, it reconnects and shows the timer again.
- [ ] e2e: a player name `Sara` inside a Persian sentence renders inside a `bdi` with `data-latin="name"`; the
  address renders in an LTR box with Latin digits; every other number on the screens is in Persian digits.
- [ ] `<html>` has `lang="fa"`, `dir="rtl"` and `data-theme`; switching `data-theme` to `a` or `c` in a test
  changes the computed `--bg` to `#0a0a0c` or `#ece2cb`.
- [ ] `external-requests.json` is an empty list; fonts load from the server (checked by the runner).
- [ ] `grep -rE "AudioContext|<audio|new Audio\\(" src/` finds nothing (part of `scripts/checks/S2.sh`).
- [ ] `assets/keepawake.mp4` exists, under 20 KB, with no audio track (checked by a Node test reading the MP4
  boxes, or by `avconvert`/`mdls` in `S2.sh`).
**Verification.** `scripts/verify.sh S2`; `ui-reviewer` on `plans/S2/shots/`.
**Human check.** M1 device session, needs at least one iPhone, one Android phone and the laptop browser on the
real Wi-Fi (T6):
1. `npm run netcheck`; God phone scans the terminal QR and pairs; two more phones open the player page; the
   laptop opens `/screen` full screen.
2. God starts the timer: all screens agree to within about half a second by eye (architecture fact 3).
3. Lock one iPhone and one Android phone for 60 s, unlock: each shows the current timer within 3 s without a
   tap (fact 2).
4. Leave a phone untouched for 5 minutes after its first tap with the page open: the screen stays on (fact 1).
5. If phones cannot reach the laptop: repeat on the laptop's hotspot and write which network worked (fact 9).
6. A second phone asks to be God; the first allows it.
Record results per phone model and browser in `plans/S2/verification.md`.

## Step S3 — Engine foundation: state, setup, seating, dealing
**Milestone:** M2 — Rules engine, lobby to role card
**Tier:** core
**Rules:** R30, R31, R32, R33
**UX:** UX2, UX3
**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`
**Arms:** rules-coverage
**Goal.** The pure engine skeleton every later step extends: all ids, the full state, every event and command
type, role data, and the rules for setup, seating, dealing and the introduction night.
**In scope.**
- Types per architecture "Data and event schema": ids, `Game`, `Player`, `Settings`, `NightRecord`, `Published`,
  `Timer`, every event in the events table and the command union (implementations for night, day and cards come
  in S4, S6, S7: `decide` refuses them with `notYet` until then).
- `src/engine/roles.ts`: the "Role data points" table as typed data (side, season, default night step, action
  kind, uses, self uses, targets, passives, fixed order); fixed role order list; card ids.
- `decide(state, command, env)`, `evolve`, `fold`; `env = { now, random }` supplied by the caller; refusals as
  `{ key, params }`.
- Lobby and setup: `GameCreated`, `ThemeChanged` (refused after dealing, UX13), `PlayerAdded`,
  `PlayerRemoved`, `ClaimReleased`, `AvatarChanged`, `SettingsChanged`, `SetupConfirmed` with
  `validateSetup` (R32 refusals and warnings, the ⌊players ÷ 3⌋ suggestion, Joker-before-Detective order).
- Seating (R33): `SeatsSet{order}` from clockwise taps; moving a player shifts the seats between.
- Dealing (R31): automatic `RolesDealt{assignments}` from `env.random`; `DeckShuffled{order}` of the enabled
  cards; manual `RoleRegistered{playerId, roleId|null}` during the introduction night with mismatch selector
  (`registrationIssues`: duplicate special role, "mafia: n of m"), day 1 refused until it matches; corrections
  any time.
- Introduction night (R30): its script selector (automatic: one mafia step; manual: mafia, then each dealt
  special role in night order) and the two other first-night settings stored in `Settings.firstNight`.
- `winCheck(state)` selector (R1 formula, citizen check first). Its `[R1]` tests come in S6 (D4).
- Fixture helpers in `tests/fixtures/` to build games from events with Persian player names.
**Out of scope.** Night script beyond the introduction night (S4); day (S6); cards' effects (S7); views (S8).
**Mandatory reading.** `CLAUDE.md`; rules.md intro, R1, R30 to R33, "Role data points"; ux-spec UX2, UX3, UX13;
architecture "Data and event schema", "Data flow", A1, A2, A8; this plan D3, D4, T11.
**Tasks.** Tests first, one per given/when/then example of R30 to R33, named `[R30] …`; show them failing; then
implement. `scripts/checks/S3.sh` runs `npm test -- tests/engine` (already covered by toolchain; the script may
only echo that it has nothing extra).
**Acceptance.**
- [ ] Every example in R30, R31, R32, R33 has its own passing `[R#]` test.
- [ ] `validateSetup` refuses each case in R32's refused list and warns for each warning case (one test per
  case, including the Joker-before-Detective order).
- [ ] `fold(events)` equals step-by-step `evolve` for a 12-player lobby-to-deal fixture; folding twice gives
  deep-equal states.
- [ ] Automatic dealing with the same `env.random` gives the same assignments; with another seed another one.
- [ ] Manual registration: day 1 is refused while `registrationIssues` is not empty; a later correction is an
  event that appears in the log.
- [ ] ESLint passes on `src/engine/` with the purity rules (no `Date`, `Math.random`, timers, I/O).
- [ ] `roles.ts` data matches the "Role data points" table row by row (a test compares against a literal copy
  of the table in the test file).
**Verification.** `scripts/verify.sh S3`; `verifier` with the rules checklist.
**Human check.** None on devices. The user reads the `[R30]` to `[R33]` test names listed in
`plans/S3/verification.md` and says if any reads wrong.

## Step S4 — Night engine
**Milestone:** M2 — Rules engine, lobby to role card
**Tier:** core
**Rules:** R2, R4, R5, R6, R7, R8, R9, R10, R11, R12, R13, R25, R28, R29
**UX:** UX6
**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`
**Arms:** —
**Goal.** God's whole night is computed by the engine: the script with fake wakes, valid targets with reasons,
the advisor chips, the simultaneous resolution with reasons per line, overrides, confirmation and the morning
items.
**In scope.**
- `nightScript(state)` (R29): every dealt role called in night order whether alive, dead, used up or bought,
  dropped only when dead and public; mafia team step while any mafia lives; fake-wake marking with reasons
  (dead, no uses, bought "ability sold" R12, Sleepwalker night R13); `NightStarted{n, script,
  fakeWakePausesMs}` with each pause drawn 5 to 9 s from `env.random`.
- Targets and advisor (`advise`): valid targets per role (R5 no mafia for the mafia shot, R7, R9, R11 including
  Joker self-mark, R12 no self, R25 no self, Die-hard inquiry count), disabled tiles with reason keys, amber and
  neutral chips from spec 6A's advisor table that concern the night, all as `{ key, params }`.
- `resolveNight(state)` (R4 simultaneous): mafia shot and Godfather final say (R5), Die-hard shield (R6),
  Doctor (R7), Professional (R8), Dr. Lecter (R9), Bodyguard redirect and shield (R10), Detective answer with
  Joker flip and Godfather (R11), Seller purchase effective next morning (R12), Sleepwalker voiding mafia-side
  actions but not passives (R13), Psychiatrist silence for the next day (R25 night part), Die-hard inquiry list in
  fixed role order with dealt roles (R28). Output: lines `{ subject, outcome, reason }`.
- `OutcomeOverridden`, `NightConfirmed{effects, lines}` applying deaths, shield breaks, spent uses, silence,
  purchase, inquiry list; Sleepwalker eliminated at confirmation (R2); morning items prepared in order (end,
  dead, silenced, bought, inquiry) and `MorningItemPublished`.
- Night-only R25 examples (targets, used-up fake wake). The day examples of R25 are S6's.
**Out of scope.** Card effects at night (Final Shot, Dizziness, Insomnia: S7, which extends these selectors);
day; views.
**Mandatory reading.** `CLAUDE.md`; rules.md R2, R4 to R13, R25, R28, R29, "Role data points"; spec section 5
and 6A "Night step anatomy" and "Rule advisor"; ux-spec F2, F3, UX6; architecture "Data and event schema", A1,
A2; this plan D3, D4.
**Tasks.** Tests first, one per example (R25: the two night examples), failing output kept; then implement.
`scripts/checks/S4.sh` as in S3.
**Acceptance.**
- [ ] Every example of R2, R4 to R13, R28, R29 and the night examples of R25 has a passing `[R#]` test.
- [ ] The resolver switches on `action.kind` and `passives`, not on role ids (a test adds a fake role reusing
  `save` with another id and checks it saves; `grep` in `S4.sh` finds no `'doctor'` string literal in the
  resolver file).
- [ ] An override changes the confirmed effect and is recorded as `OutcomeOverridden` with the original line.
- [ ] A night with the Seller buying the Godfather: the Detective's answer that night is "citizen", the next
  night "mafia" (R12 examples 3 and 4 together in one fixture).
- [ ] The fake-wake pauses in `NightStarted` are all between 5000 and 9000 ms and deterministic for a seed.
- [ ] Reason and chip keys used by the engine are listed in one exported constant (the screens' string table
  must cover them; S9/S11 check that list against `fa.json`).
**Verification.** `scripts/verify.sh S4`; `verifier` with the rules checklist.
**Human check.** None on devices; the user reads the test names in `plans/S4/verification.md`.

## Step S5 — Persian content
**Milestone:** M2 — Rules engine, lobby to role card
**Tier:** core
**Rules:** —
**UX:** UX14
**Owned paths:** `content/` (not `content/terminal.json`), `tests/content/`
**Arms:** —
**Goal.** All long Persian text exists, in the approved voice, matching the rules exactly: role cards and
reference pages, last-move cards, narrator lines, glossary.
**In scope.**
- `content/roles.json`: for each of the 14 role ids: `name_fa` (from the ux-spec vocabulary), `prompt_fa` (God's
  wake line), `card_fa` (one-line ability for the role card, "تو" voice), `reference_fa` (ability and limits,
  exact to rules.md), `example_fa` (an example of play).
- `content/cards.json`: for each of the 6 card ids: `name_fa`, `effect_fa`, `todo_fa` (what the drawer does,
  "say aloud who you choose"), `publish_fa` (line for the public screen).
- `content/narration.json`: keys for every narrator event in ux-spec F2 to F5 (night fall, each role's wake and
  sleep, fake wake uses the role's own lines, card drawer, Sleepwalker, morning with deaths, quiet morning,
  silenced, bought, inquiry, elimination by vote, by Mayor, by lottery, midday sleep, end per side, lobby
  waiting), at least three variants each, one sentence, `{name}` placeholders; humour per UX14, never mocking an
  eliminated player or hinting at a role.
- `content/glossary.json`: the general terms from the ux-spec vocabulary with one-line definitions.
- `tests/content/`: ids equal the engine's `RoleId`/`CardId`; every field present and non-empty; ≥ 3
  variants per narration key; no Latin in `_fa` values; placeholders limited to a declared set.
**Out of scope.** UI strings (`fa.json`, each UI step); terminal text (S1); art.
**Mandatory reading.** `CLAUDE.md`; rules.md in full; ux-spec F1 to F5, "Screens", UX14, "Persian vocabulary";
spec sections 3 and 8; this plan D10, T8.
**Tasks.** The planner writes the full Persian text into `plans/S5/plan.md` as tables for the user's review;
the implementer copies it into JSON and writes the tests.
**Acceptance.**
- [ ] `tests/content/` passes and fails if any role or card id is missing or a narration key has fewer than
  three variants.
- [ ] Every role's `reference_fa` covers each bullet of its rules.md entry (the verifier checks role by role
  and lists any gap).
- [ ] Every vocabulary term in ux-spec is used exactly as written (no synonyms for role or card names).
- [ ] `strings-static` passes on `content/`.
**Verification.** `scripts/verify.sh S5`; `verifier` checks each reference text against rules.md.
**Human check.** The user reads all content in `plans/S5/plan.md` (or the JSON) and approves or lists changes.
No device needed.

## Step S6 — Day engine
**Milestone:** M2 — Rules engine, lobby to role card
**Tier:** core
**Rules:** R1, R21, R22, R23, R24, R25, R26, R27
**UX:** UX1
**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`
**Arms:** —
**Goal.** The whole day in the engine: speaking order, challenges and timers, both votes with thresholds and
visibility, defense, Mayor, death lottery, eliminations and the win hint.
**In scope.**
- `speakingOrder` from the start seat, skipping eliminated and silenced (R26, R25 day part); `DayStarted`,
  `SpeakerStarted`, `ChallengeStarted` with the one-granted and one-taken limits and reasons; timers as events
  (`TimerPaused`, `TimerResumed`, `TimerExtended`, `TimerElapsed` from the system) with the paused long turn
  resumed after a challenge (R26).
- `VoteOpened{kind, visibility, accused}`, `VoteCountsSet`, `thresholds` (⌈living ÷ 2⌉ accusation,
  ⌈eligible ÷ 2⌉ one-accused), several-accused plurality and tie (R21, R22), the sum-check warning, defense
  order from the start seat, visibility defaults and per-vote switch (R24), `TallyPosted` and outcome publishing
  rules, `VoteApplied`.
- Mayor (R27): call when two or more in defense, fake call cases, cancel or eliminate, no vote after.
- Death lottery (R23): `LotteryShuffled{redIndex}`, `LotteryPicked`, physical-card path.
- `Eliminated{playerId, cause}` and `winCheck` after every elimination and after night confirmation; `[R1]`
  engine examples (the last R1 example, about screens, is S8's); `GameEnded{winner}` on God's command only.
- `NightCalled`.
- Dizzy voters' hands not counted and Green Path / Red Carpet effects are S7 (they need cards); S6 provides the
  hooks (`excludedFromAccusation`, `addedToDefense`, `uncountedVoters`) as empty sets.
**Out of scope.** Card draw and effects (S7); views.
**Mandatory reading.** `CLAUDE.md`; rules.md R1, R21 to R27, R34 intro; spec 6A "Day inputs"; ux-spec F4, UX1,
UX6; architecture "Timers", "Data and event schema"; this plan D3, D4, D11.
**Tasks.** Tests first per example (R1: all but the last; R25: the day examples); then implement.
**Acceptance.**
- [ ] Every example of R21 to R24, R26, R27, the day examples of R25 and the engine examples of R1 has a passing
  `[R#]` test.
- [ ] Thresholds use living (accusation) and eligible (elimination) counts as in R21/R22, never the counted
  hands; a test with 10 living checks 5 needed.
- [ ] A long-turn timer paused for a challenge resumes with the same remaining ms (time from `env.now`).
- [ ] `winCheck` runs after night confirmation and after each `Eliminated`; it never emits `GameEnded`.
- [ ] The Mayor call is offered whenever two or more are in defense and the Mayor is dealt, unless dead and
  public; with the Mayor bought, dead or in defense the call is marked no-effect.
**Verification.** `scripts/verify.sh S6`; `verifier` with the rules checklist.
**Human check.** None on devices; the user reads the test names.

## Step S7 — Last-move card engine
**Milestone:** M2 — Rules engine, lobby to role card
**Tier:** core
**Rules:** R3, R14, R15, R16, R17, R18, R19, R20
**UX:** UX1
**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`
**Arms:** —
**Goal.** The six cards work end to end in the engine, including their effects on the next night and day.
**In scope.**
- Deck (R16): shuffled at dealing, each card once, empty deck draws nothing, drawn by a day elimination (vote,
  lottery or Mayor) only, after the win hint (R3); `CardDrawn`, `CardChoiceSet`, `CardPublished`.
- R3: the hint first; if God ends the game no card is drawn; otherwise the draw proceeds.
- Green Path and Red Carpet (R17, R18) via S6's hooks; no effect if the chosen player died in between.
- Final Shot (R14) and Dizziness (R19) as the first night step; the mafia step offers no shot on a Final Shot
  night; Final Shot resolution rules (Doctor stops it, Die-hard shield applies, Lecter and redirect do not,
  Sleepwalker voids it); dizziness making night actions and next-day powers and votes ineffective, uses still
  spent, passives kept, the Detective's fixed "citizen" answer with a God-only note.
- Insomnia (R15): no script, no uses, next day has no night deaths and no silence.
- Beautiful Mind (R20): mafia drawer offered citizen-side roles only; right guess returns the drawer with role
  and uses and makes the named role public (`publicRoles`); wrong guess changes nothing; win check again; a
  public dead role's step is dropped (R29 interplay).
**Out of scope.** Views; recap.
**Mandatory reading.** `CLAUDE.md`; rules.md R3, R13, R14 to R20, R29; ux-spec F4 (last-move part), UX1;
this plan D3, D4.
**Tasks.** Tests first per example (R3: the engine examples; the public-screen part is S8's); then implement.
**Acceptance.**
- [ ] Every example of R14 to R20 and the engine examples of R3 has a passing `[R#]` test.
- [ ] A full-game fixture draws each enabled card at most once; with the deck switched off at setup no card is
  ever drawn.
- [ ] A player who dies at night never draws (R16 example 4).
- [ ] Dizziness of the Professional: no death from his shot, he lives (R19); of the Sleepwalker: mafia act, use
  spent.
- [ ] Undoing `CardDrawn` by re-folding without it and redrawing gives a new draw from the same remaining deck.
**Verification.** `scripts/verify.sh S7`; `verifier` with the rules checklist.
**Human check.** None on devices; the user reads the test names.

## Step S8 — Server wiring, views and secrecy
**Milestone:** M2 — Rules engine, lobby to role card
**Tier:** core
**Rules:** R1, R3, R31, R34
**UX:** UX5, UX7, UX8
**Owned paths:** `src/views/`, `src/protocol/`, `src/server/`, `src/client/shared/net/`, `tests/views/`, `tests/protocol/`, `tests/helpers/`, `tests/fixtures/`, `tests/shots/`, `package.json`, `package-lock.json`
**Arms:** secrecy
**Goal.** The real game runs on the server: commands go through the engine, every client receives only its
allow-listed view, the game survives restarts, undo works, profiles and avatars are stored.
**In scope.**
- `src/views/`: `viewFor(state, audience)` for god, player and public exactly as architecture "Audience
  filtering", built field by field; `PlayerView` and `PublicView` types holding roles only in `ownRole?` and
  `publicRole?`; the public lobby includes the QR SVG and address; night shows only `night` to players.
- Game room in the gateway: command zod schemas for every engine command, `decide` → append → save → `evolve`;
  views sent only on change, `v` per client; acks stored per command id across restarts (in the events).
- Store: `data/games/<id>.json` written to a temp file then renamed; load an unfinished game at start; refuse an
  incompatible file with a terminal message; undo = drop last God event and following system events, re-fold,
  save (UX5); `data/profiles.json`, `data/avatars/`, `data/prefs.json` (last theme).
- Join and profiles (UX8): profile list view for an unjoined phone, `join` with an existing profile or a new
  one (name ≤ 12, unique in the game, refusal key for duplicate), player token, God release of a claim; God
  edits or deletes profiles; phoneless players added by God; `POST /api/avatar` (token, JPEG/WebP magic bytes,
  300 KB cap).
- Timers wired: the timer service issues `timerElapsed` for the engine's running timer and re-arms after
  restart.
- Fixture games in `tests/fixtures/games/` for the screenshot runner (lobby, dealt, night, morning, day, vote,
  end) produced by the engine; the shots runner loads them.
- Measure folding 1,000 events (architecture fact 4) and record the number in the test output.
**Out of scope.** Screens (S9 onward); recap and history file (S17).
**Mandatory reading.** `CLAUDE.md`; rules.md R1, R3, R31, R34; ux-spec UX5, UX7, UX8, F6; architecture in full;
this plan D4, D5, D6, T7, T11, T13.
**Tasks.** Tests first: `tests/views/` unit tests (`[SECRECY:player]`, `[SECRECY:public]`), then
`tests/protocol/` scripted full games over real sockets recording every frame (automatic and manual dealing,
every role, dizziness, purchase, inquiry, Beautiful Mind, end) asserting each frame's role ids ⊆ own role ∪
public roles at that moment and no secret keys (`dizzy`, `shield`, `uses`, `inputs`, `marks`). Then implement.
**Acceptance.**
- [ ] `[SECRECY:player]` and `[SECRECY:public]` tests pass in `tests/views/` and over real sockets in
  `tests/protocol/`; one of them fails if `viewFor` is changed to spread the full player record (the verifier
  tries it).
- [ ] During a whole night of God steps, each player socket receives no frame (send-only-on-change), and the
  public socket receives only the night scene change.
- [ ] `[R31]`: with automatic dealing each phone's frames contain exactly its own role; the public socket none.
- [ ] `[R34]`: every R34 example as a test, including the eliminated player's reconnect snapshot and the dizzy
  player absent from the public snapshot.
- [ ] `[R1]` last example and `[R3]` public part: a reached win changes no player or public frame until
  `GameEnded`; after it every screen gets every role.
- [ ] Restart mid-night and mid-timer: clients reconnect to the same view; the timer ends on time.
- [ ] Undo of a published morning item returns the public view to the earlier state.
- [ ] Duplicate name in one game is refused; avatar upload over 300 KB or with PNG bytes named `.jpg` is
  refused.
- [ ] `npm run netcheck` still works (S1 tests still pass).
**Verification.** `scripts/verify.sh S8` (now with `secrecy`); `verifier` with the leak checklist.
**Human check.** None on devices (no new screens); batched into the M2 check at S10.

## Step S9 — God console: pairing, lobby, setup, seating, dealing
**Milestone:** M2 — Rules engine, lobby to role card
**Tier:** standard
**Rules:** —
**UX:** UX2, UX3, UX5, UX7, UX8, UX13, UX14
**Owned paths:** `src/client/god/`, `src/client/shared/` (not `net/`), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`
**Arms:** —
**Goal.** God prepares a whole game from his phone: pairs, approves other God devices, picks the theme, manages
the lobby and profiles, sets up the game with live refusals and warnings, seats players by tapping, and deals
automatically or registers physical cards during the introduction night.
**In scope.**
- One God layout on the tokens (UX10), status ribbon, 56 px targets, 62 px primary button at the bottom, undo
  toast (~5 s) on every action (UX5).
- Pairing approvals sheet (UX7); create game with three large theme previews, B pre-selected for the first game,
  last theme after (UX13; A and C greyed until S15/S16, D2).
- Lobby: joined and claimed profiles, add a phoneless player (existing or new profile), release a claim,
  replace or remove an avatar, edit or delete a profile (UX8).
- Setup: player count, mafia count with the suggestion, role list in fixed role order, dealing mode, long,
  challenge and defense times, accusation visibility default, first-night mode, each card on or off, fast mode;
  refusals block "confirm", warnings do not (engine `validateSetup`).
- Seating (UX3, R33): tap clockwise, numbered chips, undo last, move a player.
- Dealing: automatic deal; manual registration on the introduction night (UX2, R31): mafia step tapping every
  mafia, then each special role; mismatch chips; day 1 disabled until it matches; corrections. "Show one role"
  full-screen card with press-and-hold for a phoneless player (UX8).
- Every engine reason and chip key used by these screens is in `fa.json`.
**Out of scope.** Night script after the introduction night (S11); day (S13); player and public screens (S10).
**Mandatory reading.** `CLAUDE.md`; ux-spec F1, "God console", UX2, UX3, UX5, UX7, UX8, UX13, UX14, "Design
tokens", "Persian vocabulary"; rules.md R30 to R33; mockups (God console panels in all three); architecture
"Client"; this plan D2, D7, D9, D12.
**Tasks.** String table first; e2e specs `@S9`: pair, create game, add six profiles (two phoneless), setup with
a refusal then a valid setup, seat, deal automatic; second spec manual registration with a mismatch. Shots
states for each screen at phone size.
**Acceptance.**
- [ ] e2e `@S9` passes on Chromium and WebKit.
- [ ] Setup with 8 players and 4 mafia shows the refusal and the confirm button is disabled; 12 players with 2
  mafia confirms with the warning visible.
- [ ] Seating taps C, A, F, B, E, D give seat chips 1 to 6 in that order; undo removes D.
- [ ] Manual registration with 3 of 4 mafia tapped shows "mafia: ۳ of ۴" (in Persian) and day 1 is disabled.
- [ ] Every key in the engine's exported reason and chip list used by setup and dealing exists in `fa.json`
  (a test reads both).
- [ ] No role name appears on the lobby or seating screens; the "show one role" card hides on release.
**Verification.** `scripts/verify.sh S9`; `verifier`; `ui-reviewer` on God shots.
**Human check.** Batched into the M2 check at S10.

## Step S10 — Player and public: join, lobby, role card (theme B)
**Milestone:** M2 — Rules engine, lobby to role card
**Tier:** standard
**Rules:** —
**UX:** UX4, UX8, UX9, UX11
**Owned paths:** `src/client/player/`, `src/client/public/`, `src/client/themes/b/`, `src/client/shared/` (not `net/`), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`
**Arms:** —
**Goal.** Players scan the QR, claim or create a profile with an avatar or photo, wait in the lobby, and see
their own role on a press-and-hold card with a reference page. The public screen shows the lobby. All in theme
B as in the mockup.
**In scope.**
- Player (theme B, "تو" voice): join (profile tiles, claimed greyed, last profile first, new player with name ≤
  12 and avatar from the manifest set or photo resized on a canvas to ≤ 512 px JPEG and uploaded), lobby (own
  avatar, joined players, backdrop), role card (press and hold to reveal in 200 to 300 ms, hide on release,
  auto-hide after 4 s; theme B card back as CSS until S12), reference page (ability, limits, example, glossary,
  and a list of all roles with their emblems), roster in seat order with public roles only, dark night screen,
  keep-awake on the first tap.
- Public (theme B): lobby with QR, address box (UX9), joined avatars, a waiting line from narration; a plain
  night screen until S11.
- Emblem and avatar loading through `assets/manifest.json` with the styled fallback card (role name on the
  theme frame) and the first-letter avatar fallback (UX11, UX8).
- Phones never ask for input during play (UX4): no game controls on the player view.
**Out of scope.** Night scene, morning, day, cards, end (S11, S14); emblem art itself (S12).
**Mandatory reading.** `CLAUDE.md`; ux-spec "Player phone", "Public screen", "Visual direction", "Design
tokens", "Typography", "Motion", UX4, UX8, UX9, UX11; mockup `b-tile.html`; rules.md R34; architecture
"Client"; this plan D2, D9, D12.
**Tasks.** String table; e2e `@S10`: join with a new profile, duplicate name refused with «این نام گرفته شده»,
photo upload, claim greyed on a second phone, role card reveal and hide after deal, reload returns to the role
screen. Shots of join, lobby, role card hidden and shown, reference, public lobby.
**Acceptance.**
- [ ] e2e `@S10` passes on Chromium and WebKit.
- [ ] After automatic dealing, a player page shows its own role on press and hold and never renders another
  role (the test searches the DOM for every other role name).
- [ ] The role card hides on pointer release and by itself after 4 s.
- [ ] Reloading the player page returns to the same screen without rejoining.
- [ ] A missing manifest entry shows the fallback card with the role name.
- [ ] Public lobby shows the QR SVG and the address in an LTR box with Latin digits; no PIN anywhere.
**Verification.** `scripts/verify.sh S10`; `verifier`; `ui-reviewer` against `b-tile.html`.
**Human check.** M2 device session (iPhone, Android, laptop on the real Wi-Fi): God pairs; at least four phones
join by QR (one with a camera photo from an iPhone, fact 5); one phoneless player added; setup, seating,
automatic deal; each phone shows only its own role; then a second game with manual dealing and registration on
the introduction night; restart the server during the lobby and check every phone comes back on its own.
Compare the WebKit shots with the iPhone screens (fact 8).

## Step S11 — Night and morning screens
**Milestone:** M3 — Night, morning and art
**Tier:** standard
**Rules:** —
**UX:** UX1, UX5, UX6, UX14
**Owned paths:** `src/client/god/`, `src/client/player/`, `src/client/public/`, `src/client/themes/b/`, `src/client/shared/` (not `net/`), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`
**Arms:** —
**Goal.** God runs a whole night one step per screen in the dark, sees the private resolution with reasons,
overrides if needed, confirms, and publishes the morning item by item; the public screen plays the night and
dawn scenes and shows only what God publishes.
**In scope.**
- God night (always `night-bg`/`night-ink`, no flashes): ribbon with step n of m and living count per side;
  each step: narrator line (random variant), who wakes (name, seat, emblem), target tiles in seat order with
  advisor chips, disabled tiles with reasons, "no action" (mafia: «بدون شلیک»), Next; fake wakes marked with the
  pause bar from `NightStarted`; card drawer step; Sleepwalker; Die-hard inquiry with uses left; Detective
  answer shown large; fast mode (tap advances after a short delay with undo); overview with roles (UX6, night).
- Resolution screen: each line with its reason, override per line, confirm; then the win banner if reached
  (UX1, never blocking).
- Morning publish panel: the five items in order, one tap each, each with its narrator line.
- Event log with undo; press-and-hold about 1.5 s to undo a published item (UX5).
- Insomnia night: the God console goes straight to the next day.
- Public (theme B): night scene (slow star twinkle), dawn scene, morning items as published, inquiry list as
  roles only; scenes ≤ 4 s, only on God's trigger, reduced-motion fades.
- Player: dark screen all night; morning updates the roster only.
**Out of scope.** Day screens (S13, S14); themes A and C.
**Mandatory reading.** `CLAUDE.md`; ux-spec F2, F3, F6, "God console", "Public screen", "Motion", UX1, UX5,
UX6, UX14; spec 6A; rules.md R2, R4 to R15, R19, R28, R29; mockups (God night console in each);
`content/narration.json`; this plan D7, D9, D12.
**Tasks.** String table (every engine reason and chip key for the night); e2e `@S11` driving a scripted
12-player night with a Doctor save, a Die-hard shield, a Joker mark, a Seller purchase, then the morning
publish; shots of each step type, resolution, morning items, public night and dawn.
**Acceptance.**
- [ ] e2e `@S11` passes on Chromium and WebKit.
- [ ] Every engine reason and chip key exists in `fa.json` (the S9 test now covers the night list).
- [ ] The public page shows no death name until God taps the "dead" item; the player pages receive no frame
  during the night steps (frame count checked in the test).
- [ ] A fake-wake step shows the pause bar for the duration stored in `NightStarted`.
- [ ] Overriding a line changes the morning's dead list; undoing a published item needs a 1.5 s hold and the
  public page returns to the earlier state.
- [ ] God night screens use only `night-bg`/`night-ink` derived colours (a computed-style check finds no
  `#fff`/white text or background).
**Verification.** `scripts/verify.sh S11`; `verifier`; `ui-reviewer` (quiet night screen, mockups).
**Human check.** Batched into the M3 check below (after S12).

## Step S12 — Emblems, card backs and avatars
**Milestone:** M3 — Night, morning and art
**Tier:** standard
**Rules:** —
**UX:** UX11
**Owned paths:** `assets/emblems/`, `assets/cardbacks/`, `assets/avatars/`, `assets/manifest.json`, `tests/assets/`
**Arms:** —
**Goal.** Original line emblems for 14 roles and 6 cards, a card back per theme, and 16 avatars, all in one
style, wired through the manifest.
**In scope.**
- SVGs per the ux-spec "Artwork brief": 160 × 160 viewBox, round caps and joins, stroke 4 to 5, at most one filled
  accent shape, `currentColor` so themes tint them, the motif table for roles and cards; card backs A (amber
  wax seal), B (eight-point star), C (manila folder; the «محرمانه» stamp is not in the SVG, S16 overlays it from
  `fa.json`, T8); 16 avatars (animal or object motifs) in the same line style.
- `assets/manifest.json`: `roles`, `cards`, `cardbacks`, `avatars` maps from id to file.
- `tests/assets/`: every role and card id has an entry and a file; each SVG has the viewBox, no `<image>`, no
  `<text>`, no external reference, no script, stroke widths within 4 to 5.
**Out of scope.** Wiring code (S10 already reads the manifest); raster art.
**Mandatory reading.** `CLAUDE.md`; ux-spec "Artwork brief", UX11, "Visual direction"; the three mockups;
this plan T8.
**Tasks.** Draw, test, then regenerate shots so the role card, reference list and avatar picker show the art.
**Acceptance.**
- [ ] `tests/assets/` passes and fails if an id lacks a file.
- [ ] No emblem shows a muzzle mask, clown face, red cross, gore, logo or text (the verifier opens each SVG).
- [ ] The reference page shot shows all 14 role emblems tinted in theme B colours.
**Verification.** `scripts/verify.sh S12`; `ui-reviewer` on the shots and SVGs.
**Human check.** M3 device session: a full night with God on a phone in a dim room (screen stays dark), the
public screen on the laptop, the morning published item by item; then look at the role cards and avatars on
phones and say which emblems need redrawing.

## Step S13 — God day console
**Milestone:** M4 — Day, cards and end
**Tier:** standard
**Rules:** —
**UX:** UX1, UX5, UX6
**Owned paths:** `src/client/god/`, `src/client/shared/` (not `net/`), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`
**Arms:** —
**Goal.** God runs the whole day from one hand: speaking round with challenges and timers, votes with live
thresholds, defense, the Mayor call, the death lottery, elimination, the last-move card and the end of game.
**In scope.**
- Start seat picker, Start; speaker tiles in seat order with spoke, challenge used and silenced icons; Next
  starts the next timer and previews the following name; challenge by tapping the timer icon (disabled with
  reasons); pause and +15 s; silenced turn skipped with the chip.
- Accusation vote sheet: a counter per player in seat order from the start seat, Green Path player absent,
  live threshold «۵ از ۹», dizzy voter's neutral dot (no role words, UX6), visibility toggle, post tally.
- Defense list (Red Carpet included) and defense timers in seat order; one accused: open vote; two or more:
  midday sleep, Mayor call (real or fake marked), eyes-closed vote; sum-check warning; outcome as one Apply tap.
- Death lottery: shuffle, tap the called number, flip; physical-card path.
- Elimination, win banner (UX1) with "End game"; last-move card shown to God, choices (Green Path, Red Carpet,
  Beautiful Mind player and role with the mafia filter), publish card; "night" button.
- Eye-hold overview by day (roles and secret state only while held, UX6); event log undo with press-and-hold for
  published items (UX5); settings during play (pause, extend, fast mode).
**Out of scope.** Player and public day (S14); recap (S17).
**Mandatory reading.** `CLAUDE.md`; ux-spec F4, F5, "God console", UX1, UX5, UX6; spec 6A "Day inputs" and the
day rows of the advisor table; rules.md R1, R3, R16 to R27; this plan D7, D11, D12.
**Tasks.** String table; e2e `@S13`: a day with a challenge during a long turn, an accusation vote sending two
to defense, the Mayor fake call, a tie and a lottery, a card draw (Beautiful Mind right guess), the win banner
and End game. Shots of each screen.
**Acceptance.**
- [ ] e2e `@S13` passes on Chromium and WebKit.
- [ ] No role name or secret-state word is in the DOM of a day screen unless the eye control is held (test reads
  the DOM with and without the hold).
- [ ] Challenge icons disable with the R26 reasons; a long-turn timer pauses during a challenge and resumes with
  the same remaining time on screen.
- [ ] With 9 living, the threshold label shows Persian «۵» and the counts sum warning appears when 6 of 7 are
  entered.
- [ ] After End game, the God console shows all roles and the winners.
**Verification.** `scripts/verify.sh S13`; `verifier`; `ui-reviewer`.
**Human check.** Batched into the M4 check at S14.

## Step S19 — Day and night number in the views
**Milestone:** M4 — Day, cards and end
**Tier:** core
**Rules:** —
**UX:** —
**Owned paths:** `src/views/`, `src/protocol/`, `tests/views/`, `tests/protocol/`
**Arms:** —
**Goal.** The player and public views carry the number of the current day and of the current night, so S14 can show
them (the phone header by day and night, the laptop dawn «صبح روز n»). Added after S13 at the user's request
(2026-12-20); the id S19 is out of order because the check scripts accept only `S<number>`. Run it before S14.
**In scope.**
- Add the day number and the night number to `PlayerView` and `PublicView` in every in-game phase where they mean
  something (night, morning, day), with the types in `src/views/types.ts` and, only if the view types are shared
  there, `src/protocol/`. Both numbers are public information; no role, no secret state, no new data about any
  player.
- View tests for both numbers in each phase, for the player and the public audience.
**Out of scope.** Any screen or string (S14 draws the numbers); the God view (it has them); a change to what any
audience may see beyond these two numbers.
**Mandatory reading.** `CLAUDE.md`; the architecture's sections on views and secrecy; `src/views/` (types first);
`plans/S10/verification.md` and `plans/S11/verification.md`, the open points about the missing day number.
**Tasks.** View tests first, seen failing; then the two fields. The secrecy tests (`[SECRECY:player]`,
`[SECRECY:public]`) must stay armed and pass unchanged.
**Acceptance.**
- [ ] The player view and the public view carry the day number and the night number in every phase where they apply
  (view tests).
- [ ] The secrecy tests pass unchanged; the diff adds no role and no secret state to any non-God view.
- [ ] Existing view and protocol tests keep every assertion; exact-shape assertions gain only the two new fields.
- [ ] No file under `src/client/` changed.
**Verification.** `scripts/verify.sh S19`; `verifier` (secrecy review).
**Human check.** None; the numbers are drawn and checked in S14.

## Step S20 — Public view: last-move card only on the day it was published
**Milestone:** M4 — Day, cards and end
**Tier:** core
**Rules:** —
**UX:** —
**Owned paths:** `src/views/`, `tests/views/`
**Arms:** —
**Goal.** The public view's `card` shows a last-move card only while the current day's draw is published. Today
`PublicView.card` is set from `published.card`, which the engine never clears (`evolve.ts` `CardPublished`;
`DayStarted` copies it), so from day 3 on the room's screen would show day 2's card, also while today's drawer
holds a new, unpublished one. Found by the S14 planner (2026-12-21); the user chose this fix (a) on 2026-12-21.
The id S20 is out of order for the same reason as S19. Run it after S19 and before S14.
**In scope.**
- In the public view, carry `card` only when the latest last-move draw (`lastMoves.at(-1)`) is published, its day
  is today, and the phase is day. Otherwise `card` is absent.
- View tests for: published today (card shown), published on an earlier day (absent), today's draw not yet
  published (absent), night and morning (absent), and a `[SECRECY:public]` case that an unpublished card never
  reaches the public view.
**Out of scope.** The engine (it keeps the record); the player and God views; any screen or string.
**Mandatory reading.** `CLAUDE.md`; `plans/S14/plan.md` decision 1; `src/views/public.ts` and `types.ts`; the
engine's last-move card state (`src/engine/` `evolve.ts`, read only); `plans/S19/verification.md`.
**Tasks.** View tests first, seen failing; then the rule.
**Acceptance.**
- [ ] The public view shows the card only while the current day's draw is published (view tests).
- [ ] The secrecy tests pass unchanged; the diff adds no role and no secret state to any non-God view.
- [ ] Existing view tests keep every assertion.
- [ ] No file under `src/client/`, `src/engine/` or `src/protocol/` changed.
**Verification.** `scripts/verify.sh S20`; `verifier` (secrecy review).
**Human check.** None; the card is drawn and checked in S14.

## Step S14 — Player and public day, cards and end (theme B)
**Milestone:** M4 — Day, cards and end
**Tier:** standard
**Rules:** —
**UX:** UX1, UX4, UX9, UX12
**Owned paths:** `src/client/player/`, `src/client/public/`, `src/client/themes/b/`, `src/client/shared/` (not `net/`), `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`
**Arms:** —
**Goal.** The day as players and the room see it: the speaker's own timer on his phone, the public stage with
the big timer, queue and roster, published tallies, the lottery, the last-move card flip, and the end scene with
every role.
**In scope.**
- Draw the day and night numbers that S19 adds to the views: the phone header (day by day, night by night) and
  the laptop dawn «صبح روز n» (S11 left that screen with «صبح» only). New strings go in this step's table.
- Player: own timer ring (long, challenge, defense) synced, colour change in the last 10 s, vibration at the end
  where allowed (best effort); others' turns: who is speaking, no timer; roster with public role tags;
  last-move card flip on the drawer's phone with name and what to do; "you are out" state; end: own role,
  winners, every role.
- Public (theme B): current speaker with the large ring, challenged player, speaking queue, roster alive and
  out, posted open tallies, closed votes as outcome only, midday sleep scene, lottery cards and flip, published
  card, public role tags (Beautiful Mind, inquiry roles without names), the end scene of the winning side and all
  roles revealed (scenes ≤ 4 s).
- A phoneless player's own timer is visible on the public screen (UX8 note).
**Out of scope.** Recap timeline and history (S17); themes A and C.
**Mandatory reading.** `CLAUDE.md`; ux-spec F4, F5, "Player phone", "Public screen", "Motion", UX1, UX4,
UX9, UX12; mockup `b-tile.html`; rules.md R16, R20, R23, R24, R34; architecture "Timers"; this plan D9, D12.
**Tasks.** String table; e2e `@S14`: the remaining times on speaker phone, God and public within 300 ms;
tally posting; lottery flip; card flip on the drawer's page only; end reveal; and a lobby-to-win run of a game
with only Simple citizens and Simple mafia (spec 11 cross-cutting check).
**Acceptance.**
- [ ] e2e `@S14` passes on Chromium and WebKit, including the Simple-roles-only game from lobby to end.
- [ ] The public page shows no tally of a closed vote, only its outcome; an open tally only after God posts it.
- [ ] Only the drawer's page shows the last-move card before God publishes it.
- [ ] Before `GameEnded` no public or player page contains a role other than its own and the public ones; after
  it every page shows every role.
- [ ] Timer colour changes at 10 s remaining (computed style read at 11 s and 9 s).
**Verification.** `scripts/verify.sh S14`; `verifier`; `ui-reviewer` against `b-tile.html`.
**Human check.** M4 device session = trial dress rehearsal: a full game with at least 8 people (or the user
with several phones) on theme B, lobby to end; three screens' countdowns agree within about half a second
(fact 3); lock and unlock phones mid-day; restart the server once mid-day. Write what felt slow or confusing;
small points go to `/tweak`.

## Step S15 — Theme A layouts
**Milestone:** M5 — Themes A and C
**Tier:** standard
**Rules:** —
**UX:** UX10
**Owned paths:** `src/client/themes/a/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `src/client/player/PlayerApp.tsx`, `src/client/public/PublicApp.tsx`, `src/client/god/themes.ts` (the last three added 2026-12-21 at the user's approval: the shells choose the layout set by `view.theme` and `isBuilt()` greys A in the picker; S16 needs the same for C)
**Arms:** —
**Goal.** Theme A «شب نوآر» has its own player and public layouts for every screen built in S10, S11 and S14,
and God can pick it.
**In scope.** Layouts per `a-noir.html`: spotlight frame, film grain, Lalezar display, ring timer, amber wax seal
card back, slow fades and light swelling; enable A in the theme picker. Same data, rules and secrecy as B.
**Out of scope.** Theme C; any behaviour change.
**Mandatory reading.** `CLAUDE.md`; ux-spec "Visual direction", "Design tokens", "Typography", "Motion", UX10;
mockup `a-noir.html`; the theme B layouts in `src/client/themes/b/`; this plan D2, D7, D9.
**Tasks.** Shots of every player and public state in theme A; e2e `@S15` runs the S14 flow in theme A.
**Acceptance.**
- [ ] e2e `@S15` passes; shots exist for every state the B layouts have, with a `-a` suffix.
- [ ] Theme A is selectable at game creation and stays fixed after dealing.
**Verification.** `scripts/verify.sh S15`; `ui-reviewer` against `a-noir.html`.
**Human check.** Batched into the M5 check at S16.

## Step S21 — Remote review: recorded game and review page
**Milestone:** M5 — Themes (tooling, not part of the product)
**Tier:** standard
**Rules:** —
**UX:** —
**Owned paths:** `playwright.review.config.ts`, `tests/review/`, `scripts/review/`, `content/review.json`, `package.json`, `package-lock.json`, `README.md`
**Arms:** —
**Goal.** The user is often remote with no access to the Mac. Give him a way to review the app without devices: one
command that plays a full game on emulated phones, the laptop screen and the God console, records a video per screen,
saves a still at each stage, and writes a static review page he can open from anywhere. Added after S15 at the user's
request (2026-12-21); the id S21 is out of order for the same reason as S19.
**In scope.**
- A separate Playwright config (`playwright.review.config.ts`) with video on and its own output folder (git-ignored); the
  default `npm run e2e` and the gate stay untouched and no slower.
- A review spec (`tests/review/`) that reuses the existing full-game flow and helpers (`tests/e2e/`, read only) with short
  pauses between stages so the clips are watchable; one video per context (each phone, the laptop screen, God).
- A script (`scripts/review/`) that builds a static, offline `index.html` listing videos and stills by stage, each with a
  checkbox and a note field (kept in `localStorage`, exportable as text). Persian labels in a content file, not in code.
- An npm script `review` (and a line in `README.md`).
**Out of scope.** Any change to the product code, the engine, the gate scripts or `playwright.config.ts`; real network,
vibration or timer behaviour (needs the real-device rehearsal).
**Mandatory reading.** `CLAUDE.md`; `playwright.config.ts`; `tests/e2e/fixtures.ts`, `tests/e2e/simple-game.spec.ts`;
`tests/shots/` (the stills runner).
**Tasks.** A run of the review command on this Mac, one job at a time (8 GB); the page opens offline and plays the clips.
**Acceptance.**
- [ ] `npm run review` produces videos for every screen of one full game, the stills, and `index.html` that works offline.
- [ ] `npm run e2e`, `scripts/verify.sh` and their timings are unchanged (no change to `playwright.config.ts`).
- [ ] No Persian text outside a content file or `fa.json`; nothing loaded from the internet.
- [ ] No role is shown on a player or public clip before the end scene (the existing secrecy checks cover the app; the
  review page adds no data).
**Verification.** `scripts/verify.sh S21`; `verifier`.
**Human check.** None (V gate); the user opens the page once and says whether it is useful.

## Step S22 — Challenges: one per player per round, any time in the speaking stage
**Milestone:** M4 — Day, cards and end
**Tier:** core
**Rules:** R26 (changed by this step)
**UX:** —
**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`, `src/views/`, `tests/views/`, `tests/protocol/`, `docs/design/rules.md`, `tests/e2e/`, `tests/shots/`, and, only to fix a defect that the new no-current-speaker e2e test finds, `src/client/god/`, `src/client/player/`, `src/client/public/`, `src/client/themes/`
**Arms:** —
**Goal.** The user changed the challenge rule on 2026-12-21 (a `/tweak` request handed over here because it changes a rule).
A challenge is the chance for a player to have a short talk out of his normal turn and challenge others. Every living
player has one challenge per round. God starts it whenever the group agrees, at any time in the speaking stage: before
the first speaker, between turns, during a turn or after the last turn. The app only tracks who used his challenge and
runs the timer. Today a challenge needs a current speaker, is booked to him, and each speaker may grant only one.
**In scope.**
- `docs/design/rules.md` R26: replace "a speaker may grant at most one challenge during his long turn" by "every living
  player has one challenge per round, started by God at any time in the speaking stage". Keep one per player per round,
  none in defense, silenced players excluded (R25), none while it is the player's own long turn. Replace the two examples
  about the speaker having granted by examples for "before the first speaker" and "between two turns". Mark it under
  "Change from spec". The user approved this edit by asking for it.
- Engine: drop the `speakerGranted` limit and the need for a living current speaker in `startChallenge` and the tile check;
  `ChallengeStarted` no longer books a grant to a speaker (keep the event payload `{ playerId }`). A running or paused long
  turn still pauses and resumes after the challenge (its remaining time in `resumes`); with no long turn running the
  challenge runs alone and nothing resumes. Existing games and fixtures must still load.
- Tests first, named `[R26]`, seen failing: a challenge before the first speaker; between two turns; during a turn (pause
  and resume from the same remaining time); a second challenge for the same player refused (`challengeTaken`); the speaker
  himself refused (`isSpeaker`); a silenced player refused; none in defense; a speaker may now start a second challenge
  after one was started in his turn. View tests: the player and public views show the challenge timer with no current
  speaker and no role or secret. One e2e test with no current speaker: God taps a challenge before the first speaker; the
  phone of the challenged player and the public screen show the ring (themes A and B).
**Out of scope.** The speaking order, defense, votes, last-move cards, new Persian strings (the unused reason text for
`speakerGranted` may stay in `fa.json`; if it must be removed, that is a tweak), the recap.
**Mandatory reading.** `CLAUDE.md`; `docs/design/rules.md` R22, R25, R26; `src/engine/day/` (decide, order, timer),
`src/engine/evolve.ts` (`ChallengeStarted`); `plans/S6/verification.md`; `plans/S14/verification.md`; the God day console
(`src/client/god/day/`) read only.
**Tasks.** Rules text, then tests failing, then the engine, then the e2e and client check; regenerate the S21 recording
after the step (`npm run review`) so the user can see it.
**Acceptance.**
- [ ] A challenge can start before the first speaker, between turns and during a turn; each player at most once per round;
  none for silenced players, none in defense, none for the player who is speaking his own long turn.
- [ ] A running long turn pauses at its remaining time and resumes from it when the challenge ends; with none running the
  challenge ends and nothing resumes.
- [ ] R26 in `rules.md` and its examples match the engine and tests; every `[R26]` example has a test.
- [ ] Existing engine, view, protocol and e2e tests keep every assertion, except the two tests about the speaker having
  granted, which are replaced by the new ones (listed in `verification.md`).
- [ ] No role or private state in any non-God view (secrecy tests pass unchanged).
**Verification.** `scripts/verify.sh S22`; `verifier` (rules and secrecy review); `ui-reviewer` only if a client file changed.
**Human check.** None (V gate); the user tries it in the S21 recording or on devices.

## Step S23 — God reveals the full recap after the end
**Milestone:** M6 — Recap, history and polish
**Tier:** core
**Rules:** R16, R19, R34 (changed by this step)
**UX:** UX8
**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`, `src/views/`, `tests/views/`, `src/protocol/`, `tests/protocol/`, `src/server/game/room.ts`, `src/server/store/`, `docs/design/rules.md`, `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `src/client/themes/recap/rows.ts`, `src/client/themes/recap/recap.css` (the room's no-effect notes) and `docs/architecture/architecture.md` (one Events row), widened at the user's approval 2026-12-22
**Arms:** —
**Goal.** The user decided on 2026-12-22 (after S17): once the game has ended, everything may be shown to everyone, but God approves it.
Today the recap that phones and the laptop get after «پایان بازی» leaves out the Dizziness pick, the dizzy player's acts
that night and Mayor calls that had no effect (R16, R19 as written), which is pointless because readers can infer them.
After this step God has one action on his end screen, «reveal everything». Until he takes it, phones and the laptop keep
what S17 gave them; after it, they get the same full recap as God, including the Dizziness pick, the dizzy marks, the
no-effect Mayor calls and every drawn card.
**In scope.**
- `docs/design/rules.md` R16, R19, R34: add the end clause (after the game has ended, God may reveal everything to every
  screen; before that, and in play, nothing changes), mark it under "Change from spec". The user approved this by asking for it.
- Engine and protocol: a God-only command that is accepted only after `GameEnded`, once, written to the event log as its
  own event so that undo, reconnect and replay agree; an `ended` state that tells whether the reveal happened. Existing
  games and fixtures must still load.
- Views: the recap filter of S17 (`roomRecap`, the allow-list) applies the full recap to phones and the laptop only after
  the reveal. Before the reveal nothing changes. The history file keeps the full recap for God as today.
- God's end screen: one control (new Persian string in `fa.json`, wording proposed by the planner for the user's review);
  it is hidden or inert after the reveal. Undoing «پایان بازی» removes the reveal.
- Tests first, named `[R16]`, `[R19]`, `[R34]` and `[SECRECY:player]`/`[SECRECY:public]`, seen failing: no reveal before the
  end; no reveal twice; before the reveal phones and the laptop get exactly the S17 recap (no Dizziness pick); after it they
  get the full recap; no role or night act reaches a phone or the laptop before the end in any prefix of a game; undo and
  reconnect keep the reveal state.
**Out of scope.** The recap screens' layout and themes (they render whatever recap arrives), history list, replay, any change
before `GameEnded`, new Persian strings other than the one control.
**Mandatory reading.** `CLAUDE.md`; `docs/design/rules.md` R16, R19, R34; `plans/S17/plan.md`, `plans/S17/verification.md`
(open point on Dizziness); `src/views/recap.ts`, `src/server/game/room.ts` (`currentRecap`); the God end screen.
**Tasks.** Rules text, then tests failing, then engine and protocol, views, room, God screen, then the e2e and shots.
**Acceptance.**
- [ ] The reveal is refused before `GameEnded` and after a first reveal; only God can send it.
- [ ] Before the reveal phones and the laptop get the S17 recap unchanged; after it they get the full recap (Dizziness pick,
  dizzy marks, no-effect Mayor calls, every card) and God's view is unchanged.
- [ ] Before `GameEnded` no screen other than God's has any recap, role or night act (secrecy tests pass for every prefix).
- [ ] Undo of `GameEnded` and reconnect keep the reveal state consistent; old logs and fixtures load.
- [ ] R16, R19, R34 in `rules.md` match the engine and tests; every changed rule example has a test.
- [ ] The new string is in `fa.json` only, and the user reviewed its wording.
**Verification.** `scripts/verify.sh S23`; `verifier` (rules and secrecy review); `ui-reviewer` for the changed God screen.
**Human check.** None (V gate); the user tries it in the review recording or on devices.

## Step S24 — Role portraits on the role card and God's show-role sheet
**Milestone:** M6 — Recap, history and polish
**Tier:** standard
**Rules:** —
**UX:** UX1, UX10, UX11
**Owned paths:** `assets/portraits/`, `assets/manifest.json`, `tests/assets/`, `src/client/shared/art.ts`, `src/client/shared/ui/`, `src/client/themes/`, `src/client/god/`, `src/client/player/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `docs/design/ux-spec.md` (UX9, UX11 and the Artwork brief), widened at the user's approval 2026-12-22
**Arms:** —
**Goal.** The user decided on 2026-12-22 (after a product-designer review) to use the funny Gemini role portraits. The player's
own role card on the phone and God's show-role sheet show the role's portrait as the hero, in all three themes, with the
line-art emblem kept beside it as a small seal. The English role-name caption baked into the portraits stays as it is (the
user's decision). The portrait sits beside the emblem, never instead of it.
**In scope.**
- Assets: convert the two new raw JPEGs (`assets/gemeni-generated/roles/detective.jpeg`, `professional.jpeg`; the folder is
  untracked and stays so) to `assets/portraits/detective.webp` and `professional.webp` with the same rules as the 12 others
  (512×512 WebP, at most 80 KB, no metadata, named by role id); add a `portraits` key to `assets/manifest.json` and keep
  `tests/assets` green. A role with no portrait falls back to its emblem in the same frame size.
- The player's role card (themes A, B, C) and God's show-role sheet: the portrait framed by theme (A round medallion with an
  amber rim and a dark vignette, B arched portrait on navy, C Polaroid with tape and the stamp), the emblem as a small seal
  or stamp. Fixed-size frame so nothing shifts; the portrait is decoded before the card flip (S18's two-sided flip) and the
  emblem shows until it is ready or if it fails; empty alt text (the Persian role name is the text).
- Secrecy: a phone requests only its own role's file and only after the deal; never preload the 12; no portrait per seat; the
  laptop (public screen) and every other screen request nothing. A test records the requests of a phone and of the laptop.
**Out of scope.** The end-of-game roster, the out reveal, God's seat sheet, the role reference list, the lobby and deal, the
lottery and card scenes, a new theme, regenerating or cropping the portraits, new Persian strings (none expected).
**Mandatory reading.** `CLAUDE.md`; `plans/S18/verification.md` (card flips, contrast and layout lessons);
`docs/design/ux-spec.md` UX1, UX10, UX11; `src/client/shared/art.ts`, `src/client/shared/ui/Emblem.tsx`, `CardBack.tsx`;
the three themes' `player/RoleCard.tsx`; God's show-role sheet; `tests/assets/art.test.ts`.
**Tasks.** Tests first (assets, the request log, the three themes' role cards), then the assets, the shared Portrait
component, the three frames, God's sheet, then e2e and shots.
**Acceptance.**
- [ ] 14 portraits in `assets/portraits/`, each passing the asset test; the manifest lists them.
- [ ] The role card of a phone shows its own role's portrait and emblem seal in A, B and C; God's show-role sheet likewise;
  a role without a portrait shows the emblem in the same frame.
- [ ] A phone loads only its own role's portrait file after the deal; the laptop and other phones load none (request-log test).
- [ ] No Persian is added outside `fa.json`; the card flip, reduced motion, 15 px phone text and 4.5:1 contrast still hold.
**Verification.** `scripts/verify.sh S24`; `verifier`; `ui-reviewer` for the new role cards and God's sheet.
**Human check.** None (V gate); the user looks at the review recording or devices.

## Step S16 — Theme C layouts
**Milestone:** M5 — Themes A and C
**Tier:** standard
**Rules:** —
**UX:** UX10
**Owned paths:** `src/client/themes/c/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`, `src/client/player/PlayerApp.tsx`, `src/client/public/PublicApp.tsx`, `src/client/god/themes.ts`, `tests/review/game.spec.ts` (the last four added 2026-12-21 at the user's approval of plans/S16/plan.md decisions 1 and 11: the shells choose the layout set by `view.theme`, `isBuilt()` greys C in the picker, and the review recording takes theme `c`)
**Gate changes:** `scripts/review/run.mjs`, `scripts/review/page.mjs` (decision 11: accept theme `c`)
**Arms:** —
**Goal.** Theme C «پرونده» has its own layouts: case file, polaroid roster, burning fuse timer.
**In scope.** Layouts per `c-dossier.html`; Markazi Text display; fuse bar timer with the last-10-s colour; paper
slides and the stamp thump (scale 1.15 to 1 in 180 ms); the «محرمانه» stamp as HTML text from `fa.json` over the
manila card back; enable C in the picker.
**Out of scope.** Behaviour changes.
**Mandatory reading.** `CLAUDE.md`; ux-spec "Visual direction", "Design tokens", "Typography", "Motion", UX10;
mockup `c-dossier.html`; theme B and A layouts; this plan D7, D9, T8.
**Tasks.** As S15 with `-c` shots and e2e `@S16`.
**Acceptance.**
- [ ] e2e `@S16` passes; shots for every state with a `-c` suffix.
- [ ] The fuse bar shrinks with the remaining time (width read at two times) and changes colour in the last 10 s.
**Verification.** `scripts/verify.sh S16`; `ui-reviewer` against `c-dossier.html`.
**Human check.** M5 device session: one short game in A and one in C on real phones and the laptop; say which
theme reads best across the room.

## Step S17 — Recap and session history
**Milestone:** M6 — Recap, history and polish
**Tier:** core
**Rules:** —
**UX:** UX8
**Owned paths:** `src/engine/recap.ts`, `tests/engine/recap/`, `src/views/`, `src/server/store/`, `src/client/god/`, `src/client/player/`, `src/client/public/`, `src/client/themes/`, `src/client/fa.json`, `content/narration.json`, `tests/views/`, `tests/protocol/`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/games/`, `src/server/game/room.ts` (added 2026-12-21 at the user's approval of plans/S17/plan.md decision 1: nothing else reacts to `GameEnded`, and the history write, its undo and the recap for the views go there)
**Arms:** —
**Goal.** After the end, every screen can show a timeline of the game, and finished games are listed on the
laptop with winners, rosters and roles.
**In scope.**
- `recap(events)` pure selector: nights and days in order with who was shot, saved, checked (with the given
  answer), silenced, bought, voted out, Joker marks, Sleepwalker, cards and their choices, Mayor decisions.
- On `GameEnded`, write `data/history/<date>-<gameId>.json` per architecture; history list on the God console
  (game creation screen) and a per-profile games count (UX8 "later his game history").
- Recap views: only after `GameEnded`, for every audience (R34 allows every role then); timeline screens on
  public and player in all built themes.
**Out of scope.** Replay of finished games; editing history.
**Mandatory reading.** `CLAUDE.md`; ux-spec F5; spec 8 recap and history; architecture "Persistence and undo",
"Audience filtering"; rules.md R34.
**Tasks.** Recap tests on the S8 full-game fixtures first; a `[SECRECY:player]`/`[SECRECY:public]` test that no
recap data reaches a client before `GameEnded`; then screens.
**Acceptance.**
- [ ] The recap of a fixture game lists every event kind above in the right night or day.
- [ ] No recap field is in any player or public frame before `GameEnded` (tagged secrecy test).
- [ ] After a game ends, `data/history/` (under the test `DATA_DIR`) holds its summary and the God history list
  shows it after a server restart.
**Verification.** `scripts/verify.sh S17`; `verifier` (leak checklist); `ui-reviewer`.
**Human check.** Batched into the M6 check at S18.

## Step S18 — Motion and finish
**Milestone:** M6 — Recap, history and polish
**Tier:** standard
**Rules:** —
**UX:** UX10, UX14
**Owned paths:** `src/client/` (not `src/client/shared/net/`), `README.md`, `tests/e2e/`, `tests/shots/`
**Arms:** —
**Goal.** The scenes feel finished in every theme without breaking the "helper, not the star" budget, and the
owner has a short guide for game night.
**In scope.** Night fall, dawn, elimination and end scenes per theme within the ux-spec motion budget (≤ 4 s,
only on God's trigger, nothing looping for attention), reduced-motion fades, card flip polish, the lobby waiting
lines rotating from narration; `README.md` game-night checklist (start, pair, firewall, hotspot, netcheck).
**Out of scope.** Sound (UX12); new behaviour.
**Mandatory reading.** `CLAUDE.md`; ux-spec "Goals", "Motion", UX10, UX12, UX14; the three mockups.
**Tasks.** e2e `@S18` measures each scene's duration from the animation events; shots with reduced motion on.
**Acceptance.**
- [ ] Every scene ends within 4 s (e2e reads `animationend`/Web Animations `finished`).
- [ ] With `prefers-reduced-motion: reduce`, no transform animation runs (only opacity).
- [ ] No animation runs on the public screen without a God command in the preceding second.
**Verification.** `scripts/verify.sh S18`; `ui-reviewer`.
**Human check.** M6 device session: the real game night rehearsal in the chosen theme; the user confirms it is
ready for the real night.

## Step S25 — Record physical last-move cards
**Milestone:** M6 — Recap, history and polish
**Tier:** core
**Rules:** R16
**UX:** UX5, UX15
**Owned paths:** `src/engine/`, `tests/engine/`, `tests/fixtures/`, `src/protocol/`, `tests/protocol/`, `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`
**Arms:** —
**Goal.** Requested by the user on 2026-12-22: when roles are dealt with physical cards, the last-move cards are physical too and God only enters which card the player drew.
**In scope.**
- `drawCard` takes a card id with manual dealing (required; it must be switched on and not yet drawn) and refuses one with
  automatic dealing. The `CardDrawn` event keeps its shape, so games already logged replay unchanged.
- God's last-move panel with manual dealing: the available cards (art and name), one tap records; undo as today.
- The waiting-for-the-card rule, choices, publishing, phone card and recap behave as they do now.
**Out of scope.** A separate setup switch, changing the card effects, player phone or public screen changes, putting a card back into the deck.
**Mandatory reading.** `CLAUDE.md`; `rules.md` R16 to R20, R31; `ux-spec.md` UX15; `src/engine/cards/`; `src/client/god/day/LastMove.tsx`.
**Tasks.** Failing `[R16]` tests first, then engine and protocol, then the God panel, e2e and shots.
**Acceptance.**
- [ ] The new R16 examples pass as `[R16]` tests.
- [ ] With manual dealing God is offered only enabled, undrawn cards, and the recorded card appears on the drawer's phone.
- [ ] With automatic dealing nothing changes.
**Verification.** `scripts/verify.sh S25`; `verifier` (rules and secrecy review); `ui-reviewer` for the last-move panel.
**Human check.** None (V gate); the user tries it on devices or in the review recording, and reads the new Persian strings.

## Step S26 — Confirm the night shot
**Milestone:** M6 — Recap, history and polish
**Tier:** standard
**Rules:** —
**UX:** UX16
**Owned paths:** `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`
**Arms:** —
**Goal.** Requested by the user on 2026-12-22: the mafia often change their mind after God taps a name, so the shot gets a final confirmation by God.
**In scope.**
- Mafia step only: the main button names the selected player ("confirm the shot on ...") or says "confirm no shot"; with
  nothing selected it stays as today. Tapping another tile changes the selection and the label.
- Fast mode never advances the mafia step by itself.
**Out of scope.** Dialogs, other night steps (including the card drawer's Final Shot), the introduction night, engine or protocol changes.
**Mandatory reading.** `CLAUDE.md`; `ux-spec.md` UX16, UX5; `src/client/god/night/Step.tsx`, `fast.ts`.
**Tasks.** Failing e2e first, then the button and fast mode, then shots.
**Acceptance.**
- [ ] With fast mode on or off, the mafia step stays until God presses the button, and the last selection is the one kept.
- [ ] The button names the selected player, or no shot, inside the 390 px layout with a 12-character name.
**Verification.** `scripts/verify.sh S26`; `verifier`; `ui-reviewer` for the mafia step.
**Human check.** None (V gate); the user tries it on devices or in the review recording, and reads the new Persian strings.

## Step S27 — Removing and deleting players
**Milestone:** M6 — Recap, history and polish
**Tier:** standard
**Rules:** —
**UX:** UX17
**Owned paths:** `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`
**Arms:** —
**Goal.** Requested by the user on 2026-12-22: remove players from the saved data, and have them leave the public and God screens. Deleting exists (`deleteProfile`) but is hidden behind the rename button.
**In scope.**
- A clearly labelled edit and delete control on each saved profile in the add-player sheet.
- The lobby player sheet gains press-and-hold "delete for good": `removePlayer`, then `deleteProfile`.
- An e2e check that the removed player leaves the public screen, God's screen and the join list.
**Out of scope.** Controls on the public screen, deleting during a dealt game, rewriting the session history, server or protocol changes (if one is needed, `BLOCKED:`).
**Mandatory reading.** `CLAUDE.md`; `ux-spec.md` UX7, UX8, UX17; `src/client/god/AddSheet.tsx`, `PlayerSheet.tsx`; `deleteProfile` in `src/server/game/room.ts`.
**Tasks.** Failing e2e first, then the two controls, then shots.
**Acceptance.**
- [ ] A saved profile can be deleted from a visibly labelled control, by press-and-hold.
- [ ] From the lobby, one held action removes a player and deletes the profile; the public screen, God's screen and the
  join list no longer show them.
**Verification.** `scripts/verify.sh S27`; `verifier`; `ui-reviewer` for the changed God screens.
**Human check.** None (V gate); the user tries it on devices or in the review recording, and reads the new Persian strings.

## Step S28 — Terminal lists every address
**Milestone:** M6 — Recap, history and polish
**Tier:** standard
**Rules:** —
**UX:** —
**Owned paths:** `src/server/app.ts`, `src/server/terminal.ts`, `content/terminal.json`, `tests/protocol/terminal.test.ts`, `README.md` (the planner may add `tests/protocol/connection.test.ts` or another test that reads the terminal lines, as a decision for the user)
**Arms:** —
**Goal.** Requested by the user on 2026-12-22: `npm run start` prints the game address, God's QR code and the 6-digit code, but not the shared screen's address, so the owner must know to add `/screen`. The terminal block should list every address, each with a label: players (the join address and its QR code), the shared screen (`<address>/screen`) and God (the page address, the QR code and the 6-digit code).
**In scope.**
- New labelled lines in the terminal block (labels in `content/terminal.json`, English like the others; new keys in `TERMINAL_KEYS`), in a clear order, with the same address host and port as today; the QR code for the players' join address in the terminal.
- `tests/protocol/terminal.test.ts` updated for the new keys and the order (it pins the key list; this is why the step is not a `/tweak`); no placeholder left unfilled; no Persian letter in the terminal text.
- README: the Start section and the «Game night checklist» lines that tell the owner to read the address, so they match the new output.
**Out of scope.** Any client screen, the protocol, the gateway or sessions, new Persian strings, a clickable or colour-coded terminal, a TV or cast helper, changing how the God code or the new-code key works.
**Mandatory reading.** `CLAUDE.md`; `src/server/app.ts` (the terminal block), `src/server/terminal.ts`, `content/terminal.json`, `tests/protocol/terminal.test.ts`, the README Start and checklist sections.
**Tasks.** Test first (the new lines and order, failing), then the keys and strings, then the block in `app.ts`, then the README.
**Acceptance.**
- [ ] The terminal output lists the players' address with its QR code, the shared screen's address and God's address, QR code and 6-digit code, each under its own label, in one readable order.
- [ ] The shared screen's address is `<players' address>/screen` with the same host and port.
- [ ] The terminal test pins the new keys and order; every earlier terminal line is still printed; nothing else about the God code, the new-code key or the netcheck mode changed.
- [ ] The README matches what the terminal prints.
**Verification.** `scripts/verify.sh S28`; `verifier`. No UI review (no screen changes).
**Human check.** None (V gate); the user runs `npm run start` once and reads the terminal.

## Out of scope
- Sound of any kind, the audio aid for God (UX12, spec 6A); vibration stays.
- Night actions, votes, challenge requests or role entry on player phones (UX4).
- Season 5 and 6 roles, the Pedarkhande scenario, internet play, accounts, passwords, native apps.
- HTTPS, service worker, PWA install, Web Push, Screen Wake Lock, camera API (spec 7, A11).
- Tapping voters' names in a vote (D11).
- Replay of finished games, event versioning, snapshots, SQLite (A1, A6).
- Server-side image processing (A12); NoSleep.js or any client library beyond React (A7, A11).
- More than one game running at a time on one server.
- TV show logos, footage, cast photos or copied artwork.
- Any language other than Persian on screen, except the LAN address and player names (UX9).

## Global rules
- Read `CLAUDE.md` first. Commit on `main` only after the user's yes; never push.
- One step at a time unless the user approves a parallel wave at `/build-step`: at most two steps, disjoint
  owned paths, each in its own worktree, merged into `main` before verifying. Steps that edit
  `src/client/fa.json` never run in parallel (D7).
- Owned paths: change nothing outside the step's owned paths and the always-allowed files (T7). "Except" paths
  in the matrix are enforced by the verifier. A needed change outside them is a `BLOCKED:` line.
- Gate files (`scripts/`, `.claude/settings.json`) change only when the approved step plan lists them under
  `**Gate changes:**` with a reason. Never weaken a test, check or npm script to pass.
- Engine: pure functions; no `Date`, `Math.random`, timers or I/O; time and randomness come in `env`; every
  random draw is stored in its event (A1). Rule tests come from rules.md examples, written before the code and
  named `[R#]`. Never guess a rule: stop and ask.
- Secrecy: clients receive data only through `viewFor`; new view fields are added to the allow-list on purpose
  and covered by a `[SECRECY:*]` test. No log line, error message, ack or timing reveals a role or night input.
- Text: every UI string in `src/client/fa.json`, long Persian text in `content/*.json` (`_fa` keys). Planners
  write new strings in their plan as a table; implementers copy them exactly. Numbers in Persian digits except
  the address (UX9). Player names inside `<bdi data-latin="name">`; the address in `dir="ltr"
  data-latin="address"`.
- Nothing is loaded from the internet at run time; npm packages are installed at build time only. New npm
  dependencies are named in the step plan.
- UI steps keep the six base screenshots working, add their own states, and pass `ui-reviewer`. Browser runs use
  one worker and one browser at a time (8 GB machine).
- Tests write data only under a temporary `DATA_DIR`. Fixture player names in `tests/` are Persian.
- `plans/<id>/verification.md` contains: the real output of `scripts/verify.sh <id>`, a line
  `**Verifier:** PASS` (or FAIL with findings), a line `**Human check:** done | waived | pending` with what was
  checked on which devices, and deviations. Never invent a result; an unreachable device is a `BLOCKED:` line
  naming what the user must do.
- `/tweak` may not touch `scripts/protected-paths` entries (engine, views, protocol, gateway, sessions, store,
  timers, client net code, their tests and fixtures, lint and test config, the architecture).
