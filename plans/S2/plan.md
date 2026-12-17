# S2 plan — Client shell, network check screens, browser tooling

## Summary
**What you get.** The three pages become real Persian, right-to-left React screens in the theme B look:
the player page (`/`) shows a big synced timer in an arched ring that turns saffron in the last 10 s; God's page
(`/god`) pairs by the QR link or by typing the 6-digit code, runs the demo timer (start, pause, resume,
+15 s) and allows or rejects a second God phone; the laptop screen (`/screen`) shows the join QR, the address in
its own left-to-right box, how many devices are connected and the timer. Phones stay awake after one tap. All
three theme token sets (A, B, C) and the four bundled fonts are in place. Under the hood: `npm run build`,
`npm run e2e` (Chromium and WebKit, one at a time) and `npm run shots` (screenshots for every later step).
**What you do.** Approve this plan and decisions 1–6 below; read the Persian strings at the end. After the build:
the M1 device session (one iPhone, one Android phone, the laptop; list in "Human check").
**Risky.** (1) Phones: keep-awake by tiny video and lock/unlock reconnect are unverified until your session.
(2) Playwright and WebKit download about 1 GB once. (3) Playwright must load our `.ts` server files in its own
test loader; if it cannot, e2e starts the server as a child process instead (same checks). (4) A Persian phone
keyboard types `۱۲۳` in the code box: the page converts them before sending.
**Decisions needed (my pick in bold).**
1. `tsconfig.json` is not in S2's owned paths, but React screens (`.tsx`) fail `npm run typecheck` without
   `"jsx": "react-jsx"`. **Add `tsconfig.json` to S2's owned paths for that one option.** (Alternative:
   React without JSX, much harder to read and review.)
2. No S2 screen shows a player name, yet acceptance wants `Sara` rendered in a `bdi`. **Test the shared
   `<Name>` component in a real browser page built from its own markup plus our CSS**; real names arrive in S10.
3. D9's game fixtures (`tests/fixtures/games/*.json`) cannot load: there is no game room until S8 and the server
   has no fixture input. **S2 screenshots are driven by real commands on a server with a controllable clock;
   `tests/fixtures/games/` stays empty; S8 adds fixture loading.**
4. Keep-awake video: **embed the ~1 s MP4 in the page as a `data:` address** (the NoSleep technique), because
   iPhone Safari refuses to play a video file from a server that does not answer byte-range requests, and ours
   does not. `src/server/http/` stays unchanged.
5. **No `@vitejs/plugin-react`**: Vite 8 compiles TSX itself; hot reload is not needed.
6. **Screenshots in Chromium only** (memory); e2e in Chromium and WebKit.

## Prerequisites and traced facts (re-checked 2026-12-17)
- Repo at `9321b4b`, clean. S1 committed (`94297f1`). `plans/S1/verification.md` says PASS and the human check
  done, **but not in the gate's form**: it lacks the lines `**Verifier:** PASS` and `**Human check:** done`
  (V(S1) as defined in the step matrix). The orchestrator should add them before writing `plans/ACTIVE`
  (S2 may not edit `plans/S1/`).
- S1 left for S2 (verification "Open"): Persian text for refusal keys `stale notAllowed badCommand noTimer
  timerRunning timerPaused` (`REFUSAL_KEYS` in `src/protocol/frames.ts`) and unpaired statuses `idle badCode
  pending rejected locked` (`UnpairedStatus`). Both are in the string table below.
- Protocol and net module as built (read, not changed): `unpaired{status}` and `netcheck` views (God adds
  `step`, `pairRequests`; public adds `address`, `joinQrSvg`; no `theme`, so the shell uses `data-theme="b"`);
  commands `start pause resume extend`, payload `{}`, `at = view.step`; `connect()` gives `status`, `view`,
  `offsetMs`, `subscribe`, `command`, `pair`, `requestPair`, `decidePair`; `remainingMs()` draws the timer.
- Static server (`src/server/http/static.ts`) maps `/`, `/god`, `/screen` to `index.html`, `god.html`,
  `screen.html` in `dist/`, serves `/assets/*` from `dist/assets/`, knows `.woff2` and `.mp4`: Vite's default
  output fits it, so no server change.
- T3: `~/Library/Caches/ms-playwright` absent; `npm view`: `@playwright/test 1.66.0`, `react`/`react-dom 19.3.1`,
  `@types/react 19.3.4`, `@types/react-dom 19.3.0`, `vite 8.4.4` (already in `node_modules` through vitest,
  which accepts `^8`). 20 GiB free. T4: `/usr/bin/swift`, `/usr/bin/avconvert`, `/usr/bin/mdls` present, no
  `ffmpeg`/`ffprobe`. T6: `en0` → `192.168.2.100`. T12: six `woff2` + four `OFL-*.txt` present.
- T8–T10 hold: `.html`/`.css`/`.tsx` under `src/` are source (no Persian, no external URL even in comments;
  `ws://${location.host}` passes); `offline` needs `external-requests.json` once `screenshots` is armed.
  `tsconfig.json` has no `jsx` option (decision 1); `eslint.config.js` already covers `src/client/**/*.tsx`.

**Owned paths:** `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `playwright.config.ts`, `src/client/` (not `src/client/shared/net/`), `src/server/http/`, `assets/fonts/`, `assets/keepawake.mp4`, `tests/shots/`, `tests/e2e/`, `tests/fixtures/games/`, `scripts/checks/global/strings-rendered.mjs`

**Gate changes:** scripts/checks/global/strings-rendered.mjs
Why: architecture "Gate contract" and UX9: its header comment must name `data-latin="name"` as well as
`data-latin="address"`. Comment only; no logic change (the runner does the leaving-out).
`plans/ACTIVE` lists `src/client/` as one prefix; the verifier fails any change under `src/client/shared/net/`.

## Files and interfaces
**Dependencies** (exact pins): runtime `react 19.3.1`, `react-dom 19.3.1`; dev `vite 8.4.4`,
`@playwright/test 1.66.0`, `@types/react 19.3.4`, `@types/react-dom 19.3.0`. Nothing else (no NoSleep.js).
Scripts: `build` = `vite build`; `e2e` = `playwright test`; `shots` = `node tests/shots/run.ts`. Browsers:
`npx playwright install chromium webkit` once (a download failure is a `BLOCKED:` line).
**`tsconfig.json`**: add `"jsx": "react-jsx"` only.
**`vite.config.ts`**: `root: 'src/client'`, three HTML inputs, `outDir: '../../dist'`, `emptyOutDir`, automatic
JSX runtime through Vite's built-in transform, no external URL.
**HTML entries** `src/client/{index,god,screen}.html`: `<html lang="fa" dir="rtl" data-theme="b">`, empty
`<title>` (set from `fa.json` at run time), `#root`, one module script (`player/main.tsx`, `god/main.tsx`,
`public/main.tsx`). No text, no `<noscript>`.
**`src/client/fa.json`**: every string in the table below, nested by area (`t('netcheck.start')`).
**`src/client/shared/`** (not `net/`):
- `i18n.ts`: `t(key, params?)` → string (number params pass through `toFaDigits`, string params untouched; a
  missing key throws in dev and returns the key path in production); `<Text k params>` → fragments, where a
  param may be a React node (used for `<Name>`).
- `format.ts`: `toFaDigits(n | string)`, `fromFaDigits(s)` (Persian and Arabic-Indic digits → ASCII, for the code
  box), `formatClock(ms)` → `m:ss` in Persian digits, seconds rounded up.
- `store.ts`: `createViewStore(conn)` → `{subscribe, getSnapshot}` for `useSyncExternalStore`; snapshot
  `{status, view, offsetMs, lastRefusal: {key, at} | null}`, replaced on each `NetEvent`. `useConnection(entry)`
  opens one `connect({url: \`ws://${location.host}/ws\`, entry, storage: localStorage})` per tab.
- `Name.tsx`: `<bdi data-latin="name">` (CSS `unicode-bidi: isolate`). `Address.tsx`: label plus
  `<span dir="ltr" data-latin="address">`. `TimerRing.tsx`: SVG ring drawn each animation frame from
  `remainingMs`; root carries `data-remaining-ms` (for tests) and `data-last10` when 0 < remaining ≤ 10 000;
  digits in `--font-timer`, isolated LTR run. `ConnDot.tsx`: dot plus status text; page root carries
  `data-status`. `Toast.tsx`: refusal text for 3 s.
- `keepawake.ts`: on the first `click`/`touchend`, a hidden (1 px, opacity 0, `aria-hidden`, no title) `<video
  muted playsinline loop>` with `src` = the MP4 imported as `?inline` `data:` URL; `play()` again on
  `visibilitychange` to visible; rejections ignored. Used by player and God pages, not `/screen` (caffeinate).
- `assets/keepawake.mp4`: made once by `plans/S2/make-keepawake.swift` (AVAssetWriter, H.264, 64×64 black
  frames, about 1 s, no audio track); the script is kept in the plan folder, not in the build.
- `Shell.tsx`: sets `document.title`, `data-theme`, renders by `view.kind`; unknown kind → `app.unknownView`.
- `base.css`: reset, `@font-face` for Vazirmatn (100–900), Lalezar, Aref Ruqaa 400/700, Markazi Text 400/700
  from `assets/fonts/` (`font-display: block`), body 15 px phones / ≥ 20 px at 1280 wide, logical properties
  only, shared tokens `--space: 4px`, `--touch: 48px`, `--touch-god: 56px`, `--god-primary: 62px`.
- `vite-env.d.ts`: `/// <reference types="vite/client" />`.
**`src/client/themes/{a,b,c}/tokens.css`**: `[data-theme="x"]` blocks with exactly the ux-spec values: `--bg`,
`--surface`, `--ink`, `--muted`, `--accent`, `--accent-2`, `--danger` (B `#d65a6c`), `--danger-timer` (B
`#f3a542`; A and C = their `danger`), `--night-bg`, `--night-ink`, `--caution`, `--caution-bg`,
`--radius-card`, `--radius-tile`, `--font-display` (Lalezar / Aref Ruqaa / Markazi Text, then Vazirmatn),
`--font-timer` (B Vazirmatn 300; A, C the display face), `--texture` (B: the mockup's eight-point star tile as an
inline SVG; A grain and C fibres as CSS gradients). B's arch frame follows `docs/design/mockups/b-tile.html`.
**Screens** (`view.kind === 'netcheck'` or `'unpaired'`):
- `player/Netcheck.tsx`: title, conn dot, `TimerRing` (waiting / running / paused / ended texts), the
  keep-awake hint until the first tap.
- `god/Unpaired.tsx`: on load a `#pair=<6 digits>` hash calls `pair(code)` and is removed with
  `history.replaceState`; code box (`inputmode="numeric"`, `autocomplete="one-time-code"`, 6 digits after
  `fromFaDigits`), submit, "ask the God already in" (`requestPair`), status text per `unpaired.<status>`.
- `god/Netcheck.tsx`: one layout on tokens; pairing request cards (allow 56 px, reject); counts; timer ring;
  bottom primary 62 px button by state (start / pause / resume), secondary +15 s; refusal toast from acks.
- `public/Netcheck.tsx`: QR SVG from the view (server-made, `dangerouslySetInnerHTML`), join title, `Address`,
  counts, `TimerRing`; 1280×720 layout and a stacked phone layout.
- No `<audio>`, `AudioContext` or sound file (UX12). No `Intl` or `toLocaleString` for digits (A7).
**`scripts/checks/global/strings-rendered.mjs`**: header comment only (see Gate changes).

## Tests first
**Shared e2e fixture** `tests/e2e/fixtures.ts`: per test, an in-process `startServer` (from `src/server/app.ts`)
on port 0, `host 127.0.0.1`, `lanAddress '127.0.0.1'`, `distDir 'dist'`, a `mkdtemp` `DATA_DIR` under the OS
temp dir, `keepAwake: false`, terminal lines captured for the 6-digit code; separate browser contexts per device.
`playwright.config.ts`: `testDir tests/e2e`, `workers: 1`, projects `chromium` (Pixel 7) and `webkit`
(iPhone 13), reporters `list` + `junit` → `reports/e2e.xml`. Every title ends with `@S2`; S2.sh requires each
to pass in both projects:
1. `[A5] God pairs with the PIN and starts the timer; player and public agree within 300 ms` — reads
   `data-remaining-ms` and `Date.now()` in each page; compares after correcting for the read gap.
2. `[A4] player page reconnects after the test closes its socket and shows the timer again` (socket proxied
   with `page.routeWebSocket`; the test closes it; `data-status` returns to open, the ring shows a time).
3. `[A10] pairing link #pair= pairs and removes the code from the address bar`.
4. `[A10] wrong code shows the bad-code text; asking another God shows pending`.
5. `[UX7] a second phone asks to be God and the first allows it`.
6. `[A4] a refused command shows its Persian reason` (proxied socket answers the page's command with
   `ack{ok:false, refused:{key:'timerRunning'}}`; toast equals `t('refusal.timerRunning')`).
7. `[UX9] Latin name Sara in a Persian sentence renders isolated in bdi data-latin=name` (decision 2:
   `renderToStaticMarkup(<Text k="player.hello" params={{name: <Name>Sara</Name>}}/>)` into a page with
   `base.css`; asserts the `bdi`, computed `unicode-bidi: isolate`, and that `Sara` sits left of «سلام»).
8. `[UX9] the address is an LTR box with Latin digits; every other number is in Persian digits` (visible text of
   all three pages, outside `data-latin`, has no `[0-9]`; the address box has `dir=ltr` and the URL).
9. `[UX10] html has lang fa, dir rtl, data-theme; theme a and c change --bg` (`#0a0a0c`, `#ece2cb`; B `#0b1533`).
10. `[A11] keep-awake video starts on the first tap and restarts when visible` (`muted`, `playsInline`, `loop`,
    `data:video/mp4` src, not paused after a tap; paused then `visibilitychange` → playing).
11. `[SECRECY:public] public page never shows the God code or token` and `[SECRECY:player] player page never shows
    the God code or token` (visible text and `document.documentElement.outerHTML` hold neither the code in
    Latin or Persian digits nor the stored God token; player `localStorage` has no God token).
12. Browserless (no `page`): `[UX9] toFaDigits, fromFaDigits and formatClock`, `[UX14] every refusal key and
    unpaired status has Persian text` (imports `REFUSAL_KEYS`; statuses listed in the test).
**Screenshot runner** `tests/shots/run.ts` (`npm run shots`, Node runs it directly): builds if any file under
`src/client/`, `assets/` or `vite.config.ts` is newer than `dist/index.html`; one Chromium; for each state a fresh
in-process server (as above, `now` = a settable fixed clock) and fresh contexts; a God token got by a Node client
pairing with the printed code and put in `localStorage` by an init script. Every request not to the test origin
is aborted and recorded (WebSockets via `page.on('websocket')`) into `$SHOTS_DIR/external-requests.json`
(default `$SHOTS_DIR` = `reports/shots/`). Per shot: waits for `document.fonts.ready`, fails unless
`document.fonts.check('20px Vazirmatn')` and a `.woff2` response came from the test origin; writes
`<view>-<size>[-<state>].png` (phone 390×844, tv 1280×720) and appends `{view, size, state, texts}` to
`visible-text.json`: visible text nodes, `document.title`, `title`, `aria-label`, `placeholder`, `alt`,
leaving out only elements (and descendants) with a `data-latin` attribute. States live in
`tests/shots/states/netcheck.ts` as `{view, size, state?, setup(ctx)}`:
- base six (`player|god|public` × `phone|tv`): one device of each kind, timer paused at 42 s (start at t, pause
  at t+18 s), after a first tap;
- `player-phone-tap` (hint), `-waiting`, `-last10` (paused at 7 s), `-ended`, `-offline` (socket refused);
- `god-phone-unpaired`, `-badcode`, `-pending`, `-rejected`, `-locked` (10 wrong codes), `-request`,
  `-refused`, `-theme-a`, `-theme-c`; `public-tv-waiting`, `public-tv-last10`.

## `scripts/checks/S2.sh`
`set -uo pipefail`, repo root, `. scripts/env.sh`, collect failures, exit 1 on any:
1. `npm run build`; `dist/{index,god,screen}.html` exist, each with `lang="fa"`, `dir="rtl"`, `data-theme`.
2. `npm run e2e -- --grep @S2`; every title in "Tests first" 1–12 matches passed cases in `reports/e2e.xml`, at
   least two each (Chromium and WebKit) except the browserless ones (at least one).
3. Package rules: every version exact; `dependencies` are exactly `qrcode ws zod react react-dom`; no
   `nosleep` anywhere in `package-lock.json`.
4. No `AudioContext`, `<audio`, `new Audio(` in `src/`; no `.mp3 .wav .ogg .m4a .aac` file under `src/`, `assets/`.
5. `assets/keepawake.mp4` exists, under 20 480 bytes; a Node MP4 box walk finds `ftyp`, `moov`, at least one
   `trak` whose `hdlr` is `vide` and none `soun`.
6. `assets/fonts/` holds the six `woff2` byte-identical to `docs/design/mockups/fonts/` and the four `OFL-*.txt`.
7. Each `src/client/themes/{a,b,c}/tokens.css` sets the ux-spec hex values for `--bg --surface --ink --muted
   --accent --accent-2 --danger --night-bg --night-ink --caution` (lowercase, exact).
8. Every literal key in `t('…')` and `k="…"` under `src/client/` exists in `src/client/fa.json`; every
   `data-latin="…"` value is `name` or `address`.
9. Logical CSS only: no `(margin|padding|border)-(left|right)`, `left:`/`right:`, `text-align: left|right`,
   `float: left|right` in `src/client/**/*.css`; no `marginLeft|marginRight|paddingLeft|paddingRight` in `.tsx`.
   No `Intl.NumberFormat` or `toLocaleString` in `src/client/`.
10. Nothing changed since the base commit (line 2 of `plans/ACTIVE`) under `src/client/shared/net/`,
    `src/protocol/`, or `src/server/` outside `src/server/http/`.

## Persian strings (`src/client/fa.json`)
| Key | Persian text | Shown |
|---|---|---|
| `app.title` | شب‌های مافیا | tab title, player |
| `app.titleGod` | شب‌های مافیا · خدا | tab title, God |
| `app.titleScreen` | شب‌های مافیا · نمایشگر | tab title, laptop screen |
| `app.unknownView` | این صفحه هنوز آماده نیست. | any view the shell does not know yet |
| `conn.open` | وصله | status dot, all pages |
| `conn.connecting` | داره وصل می‌شه… | status dot |
| `conn.closed` | ارتباط قطع شد؛ خودش دوباره وصل می‌شه… | status dot, offline banner |
| `keepAwake.hint` | یه بار صفحه رو لمس کن تا گوشی خاموش نشه. | player and God, until the first tap |
| `netcheck.title` | تست شبکه | heading, all pages |
| `netcheck.playerHint` | اگه این تایمر با بقیهٔ گوشی‌ها یکیه، همه‌چی رو به‌راهه. | player, under the title |
| `timer.label` | تایمر آزمایشی | above the ring |
| `timer.waiting` | منتظر خدا که تایمر رو راه بندازه… | ring, no timer |
| `timer.paused` | متوقفه | under the digits, paused |
| `timer.ended` | وقت تموم شد! | ring, ended |
| `netcheck.start` | شروع تایمر | God primary button |
| `netcheck.pause` | مکث | God primary button, running |
| `netcheck.resume` | ادامه | God primary button, paused |
| `netcheck.extend` | {seconds} ثانیه بیشتر | God secondary button; `{seconds}` = ۱۵ |
| `netcheck.connected` | دستگاه‌های وصل | heading of the counts |
| `netcheck.countGod` | خدا: {n} | counts |
| `netcheck.countPlayer` | بازیکن‌ها: {n} | counts |
| `netcheck.countPublic` | نمایشگر: {n} | counts |
| `public.join` | با دوربین گوشی‌تون این کد رو اسکن کنید | laptop screen, above the QR |
| `public.address` | یا این آدرس رو توی مرورگر گوشی بزنید: | laptop screen, label of the address box |
| `public.hint` | تایمر همهٔ گوشی‌ها باید با تایمر این صفحه یکی باشه. | laptop screen, netcheck |
| `pair.title` | ورود خدا | God, not paired |
| `pair.codeLabel` | کد شش‌رقمی ترمینال لپ‌تاپ رو بزن: | God, above the code box |
| `pair.codePlaceholder` | کد شش‌رقمی | code box placeholder |
| `pair.submit` | ورود | God, submit |
| `pair.askTitle` | یه خدای دیگه الان وصله؟ | God, above the ask button |
| `pair.ask` | از اون اجازه بگیر | God, ask button |
| `pair.requestTitle` | یه گوشی دیگه می‌خواد خدا بشه. | paired God, request card |
| `pair.allow` | اجازه بده | request card |
| `pair.reject` | رد کن | request card |
| `unpaired.idle` | کیوآر کد ترمینال رو با دوربین گوشی اسکن کن، یا کد شش‌رقمیش رو همین‌جا بزن. | God, not paired |
| `unpaired.badCode` | این کد درست نیست یا قبلاً استفاده شده. یه بار دیگه نگاه کن و بزن. | after a wrong code |
| `unpaired.pending` | درخواستت رفت؛ صبر کن تا خدای فعلی قبول کنه. | after asking |
| `unpaired.rejected` | درخواستت رد شد. | after a rejection |
| `unpaired.locked` | کد چند بار اشتباه زده شد و باطل شد. از ترمینال لپ‌تاپ یه کد تازه بگیر. | after 10 wrong codes |
| `refusal.stale` | صفحه همین الان عوض شد؛ یه نگاه بنداز و دوباره بزن. | God toast |
| `refusal.notAllowed` | این کار فقط از دست خدا برمیاد. | toast |
| `refusal.badCommand` | این دستور رو نشناختم. | toast |
| `refusal.noTimer` | الان تایمری روشن نیست. | toast |
| `refusal.timerRunning` | تایمر همین الان روشنه. | toast |
| `refusal.timerPaused` | تایمر متوقفه؛ اول «ادامه» رو بزن. | toast |
| `theme.a` | شب نوآر | theme picker (S9) |
| `theme.b` | کاشی و ستاره | theme picker (S9) |
| `theme.c` | پرونده | theme picker (S9) |
| `theme.comingSoon` | به‌زودی | under greyed themes A and C (D2) |
| `player.hello` | سلام {name}، خوش اومدی! | player lobby (S10); the S2 name test |

## Reported, not adapted
- `tsconfig.json` missing from S2's owned paths (decision 1); D9 fixtures not loadable before S8 (decision 3);
  no name on any S2 screen (decision 2).
- `plans/S1/verification.md` lacks the gate-form lines `**Verifier:** PASS` / `**Human check:** done`.
- `scripts/checks/S1.sh` check 2 ("no Persian under `src/`") fails once `src/client/fa.json` exists, if S1.sh
  is ever re-run. The global `strings-static` check is the rule from now on.
- `unpaired.locked` cannot name the terminal key: a Latin `g` on screen would fail `strings-rendered`. The
  terminal (English, after S1) already says which key to press.

## Human check
Exactly as the implementation plan's S2 "Human check" (M1 device session, steps 1–6), plus reading the Persian
on all three screens. Results per phone model and browser go in `plans/S2/verification.md`.
