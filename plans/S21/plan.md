# S21 plan — Remote review: recorded game and review page

## Summary
**What you get.** One command, `npm run review`, plays a whole game on this Mac by itself in Chromium and films four
screens side by side: God's phone, two player phones and the laptop. The game covers all of M4: lobby (two phones
join on camera), dealing (one phone opens its role card), introduction night, day 1 with a turn, a challenge, the
last 10 s, a phoneless player's turn, an open vote with the posted tally, two defenses, the midday sleep, the
closed vote with a tie, the death lottery, the last-move card on the drawer's phone and then on the laptop. After
that come night 1, the morning «صبح روز ۲», quick days to a win, God's win hint, «پایان بازی» and the end scene with
every role. It runs once in theme B and once in theme A, with the same roles dealt. The output is one folder and
one zip: `build/mafia-review.zip`. Unzip it and open `index.html` in a computer browser. No internet and no server
are needed. Per theme you get four clips you can play together, about 20 stages with a still of each screen, a
"play from here" button, a tick «اوکیه» and a note box. «خروجی یادداشت‌ها» gives the notes as text to send back.

**What you do.** Approve decisions 1 and 2. Without them the step cannot pass the gate as written (Reported 1, 2).
Approve the rest and the string table. Sharing the zip is your call. This plan publishes nothing.

**Risky.** (1) Size. The encoder allows up to about 7.5 MB per clip-minute. The real size is only known after the
first run, so the check fails above the budget in decision 6. (2) Four recorded pages at once on 8 GB, each with its
own encoder, twice in a row. (3) God's clip follows the server state. It shows no taps, and God-only sheets that the
console opens by a tap may not appear (Reported 3). (4) WebM may not play on an iPhone (unverified). The stills
work everywhere.

**Decisions (my pick in bold).**
1. **Gate changes lists the two files `scripts/review/run.mjs` and `scripts/review/page.mjs`.** `integrity.mjs`
   treats every file under `scripts/` as a gate file and accepts only exact paths. Neither file is a check. Or: put
   both under `tests/review/` and drop `scripts/review/` from the matrix row.
2. **Widen owned paths by `content/review.json`** for the page labels (`_fa` keys). Then `strings-static` and the
   content tests cover it. Or: `scripts/review/labels.json`, which no global check reads (S21.sh would check it).
3. **Both themes by default (B, then A); `npm run review -- b` films B only.** Or: B only, and A on request.
4. **A new scripted game built only from the e2e helpers. God is driven over the Node client, as in every e2e test.
   The server runs with a fixed seed, so B and A deal the same roles and the same lottery.** The script still finds
   players by role in God's view. Or: tap God's console (more realistic, fragile, a lot more code).
5. **Four clips: God (390×844), phone 1 (seat 1: speaks first and is challenged), phone 2 (seat 2: challenges,
   defends, draws the red lottery card and the last-move card), laptop (1280×720).** The other six players have no
   phone. Eight players: Godfather, Simple mafia, Doctor, Detective, Mayor, three Simple citizens. Deck: Green Path
   only. Timers: long 15 s, challenge 8 s, defense 6 s.
6. **Limits: phone clips at 390×844, the laptop clip at 800×450 (its stills stay 1280×720), 25 fps, 2 s pause at
   each stage, at most 6 min per theme; at most 100 MB per theme and 200 MB for the zip, checked by S21.sh.** If the
   first run is over: 15 fps, then 1 s pauses, noted in build-notes.
7. **WebM clips (Playwright's own format), JPEG stills at quality 70; no MP4.** This Mac has no converter (T4).
8. **Output in `build/review/` and `build/mafia-review.zip` (git-ignored). Each run deletes the previous one.**
   Not `reports/`: every verify wipes it (`toolchain.mjs`).
9. **The page has no Latin text.** Exported notes name the theme and the stage in Persian, and the stage labels are
   unique. Terminal lines of `npm run review` are English, as the server's are.
10. **No gallery of the step screenshots.** Or: add the newest `plans/*/shots/` as JPEG (macOS `sips`). That is
    every God console state for S13, an estimated 10 to 20 MB more.

## Prerequisites and traced facts (checked 2026-12-21)
- HEAD `3e7565e` (Build S15), tree clean. `plans/S15/verification.md`: `**Verifier:** PASS`, so V(S15) is met.
  The M4 device check (H(S14)) is still deferred. This step does not replace it (no real Wi-Fi, buzz or phone clocks).
- Armed: integrity, toolchain, offline, screenshots, strings-static, strings-rendered, rules-coverage, secrecy.
  Rules "—", UX "—". Node `v24.24.0`, Playwright `1.66.0`. `~/Library/Caches/ms-playwright` holds `chromium-1259`
  and `ffmpeg-1013` (needed for video). 13 GiB free. `/usr/bin/zip` and `/usr/bin/ditto` exist.
- Playwright records video only for contexts made by its own `context` fixture (`playwright/lib/index.js`
  `_contextFactory`). The e2e `device` fixture calls `browser.newContext()`, so the review spec passes
  `recordVideo: { dir, size, fps }` itself. Encoder (`playwright-core` `coreBundle.js`): VP9 WebM, `-crf 8`, bitrate cap
  `max(1, w·h·fps / (800·450·25))` Mbit/s. A 390×844 or 800×450 clip at 25 fps is capped at 1 Mbit/s (≈ 7.5 MB/min).
- `integrity.mjs`: a changed `scripts/` file must appear verbatim under `**Gate changes:**`. `lib.mjs`:
  `scripts/` and `tests/` are not product source, so `strings-static` and `offline` skip them. ESLint ignores
  `scripts/`. Vitest takes only `tests/**/*.test.ts`. `npm run e2e` reads `tests/e2e/` only.
- `.gitignore` covers `build/` and `reports/`. `toolchain.mjs` deletes `reports/` on every verify.
- `tests/content/content.test.ts` reads every `content/*.json`. Persian only under `_fa` keys, no Latin in them.
- e2e helpers to reuse (read only): `fixtures.ts` (`test`, `untilView`, `nodeGod`), `s10-helpers.ts` (`joinNew`,
  `press`, `recordText`, `seenText`, `ROLE_NAMES`), `s11-helpers.ts` (`walk`, `hold`, `gameOf`, `byRole`),
  `s13-helpers.ts` (`vote`, `livingWithout`, `expectStage`), `s14-helpers.ts` (`publishAll`). `GodView.game` is
  the full game, including `day.lottery.redIndex`. `endGame` needs the engine's win hint (`day/decide.ts`), so the
  game is played to a real win. `startServer` takes `random`. `tests/fixtures/engine.ts` exports `seeded`, `NAMES`.

**Owned paths:** `playwright.review.config.ts`, `tests/review/`, `scripts/review/`, `package.json`,
`package-lock.json` (must stay unchanged), `README.md`, `content/review.json` (decision 2)

**Gate changes:** `scripts/review/run.mjs`, `scripts/review/page.mjs` — tooling that lives in `scripts/` as the step
says. No check, config or armed line changes. No new npm dependency.

## Files and interfaces
- `playwright.review.config.ts`: `testDir: 'tests/review'`, one worker, Chromium only (`Pixel 7` device keys for
  phones), `timeout` 10 min, `outputDir: 'build/review-tmp'`, reporters `list` and `junit` →
  `build/review-junit.xml` (outside `reports/`, so `rules-coverage` never reads it).
- `tests/review/stages.ts`: the stage ids in order (`lobby`, `role-card`, `intro-night`, `day-start`, `turn`,
  `challenge`, `last-ten`, `phoneless`, `tally`, `defense`, `midday`, `closed-vote`, `lottery`, `card-drawn`,
  `card-published`, `night`, `morning`, `day-two`, `win`, `end`) and the screen ids `god`, `phone-1`, `phone-2`,
  `screen`.
- `tests/review/recorder.ts`: `test` = e2e `test` with `room: 'game'` and `srv` overridden (same as e2e but
  `random: seeded(21)`). `screens(browser, srv)` opens the four recorded contexts and notes each video's start time.
  `stage(id)` waits `REVIEW_PAUSE_MS` (default 2000), saves a JPEG of every page to `stills/<nn>-<id>-<screen>.jpg`
  and the time. `finish()` closes the contexts, saves `videos/<screen>.webm`, and writes `run.json`
  `{ theme, seed, startedAt, players: {phone-1, phone-2}, screens: [{id, video, startMs}], stages: [{id, atMs}] }`.
- `tests/review/game.spec.ts`: one test per theme in `REVIEW_THEMES` (default `b,a`), the flow of decision 5, with
  the phone names from `NAMES` that `addPlayers` does not use. The lottery: the other defender calls a safe card and
  phone 2 the red one (`redIndex` from God's view). Then quick days: the next living mafia player is voted out, and at
  night the mafia shoot a phoneless citizen, until `stage === 'over'`. God's page holds `end-game`.
- `tests/review/page.spec.ts`: page checks (tests 3 to 5 below), on `file://`.
- `scripts/review/run.mjs` (Node, no dependency): parses the theme args. Deletes `build/review/`, `build/review-tmp/`
  and the old zip. Runs `npm run build`, then `playwright test -c playwright.review.config.ts --grep @record` with
  `REVIEW_THEMES`, then `page.mjs`. Copies `assets/fonts/Vazirmatn.woff2` and `OFL-Vazirmatn.txt` to
  `build/review/fonts/`. Zips with `zip -r -q build/mafia-review.zip review` from `build/`. Prints the sizes. Exits
  non-zero on any failure.
- `scripts/review/page.mjs`: reads `build/review/<theme>/run.json`, `content/review.json` and the theme names from
  `src/client/fa.json` (read only). Writes one `build/review/index.html` with inline CSS, inline JS and inline data
  (no `fetch`: `file://` blocks it). RTL, Vazirmatn, Persian digits. Per theme: the four `<video preload="metadata">`
  with «همه با هم پخش» / «همه رو نگه دار», then one card per stage with label, hint, four lazy stills (each links to
  its file), «از این‌جا پخش کن» (seeks each clip to `atMs − startMs − 1500`), the tick and the note. The ticks and
  notes go to `localStorage` under the run's `startedAt`. Without storage a warning line shows. Export fills a
  textarea and downloads a `.txt` through a Blob. A missing label key makes the script exit 1.
- `package.json`: only `"review": "node scripts/review/run.mjs"` is added. `README.md`: a short "Remote review"
  section (what it makes, about 12 min for both themes, where the zip is, open in a computer browser).

## Tests first (each seen failing before the code; config `playwright.review.config.ts`, Chromium)
1. `records a full game in theme b from lobby to end: dealing, night, morning, turns, challenge, defense, tally, midday, lottery, last-move card @record`
2. `records a full game in theme a from lobby to end: dealing, night, morning, turns, challenge, defense, tally, midday, lottery, last-move card @record`
   (1 and 2 also assert: each stage's screen is shown before its still (`data-screen`, `[data-ring]`,
   `[data-lottery]`, `[data-last-move]`, `[data-published-card]`). Until `GameEnded`, a phone's seen text holds no
   role name but its own, and the laptop's none (`recordText`, `ROLE_NAMES`). Every video and still is non-empty.)
3. `the review page opens from disk with nothing loaded from outside its folder and every clip plays @page`
   (every request not `file:` is aborted and recorded, and the list must be empty. Each video plays muted:
   `currentTime` > 0.5 s after 1.5 s, finite `duration` ≤ 360 s, no `error`. Each still has `naturalWidth` > 0.)
4. `a tick and a note survive a reload and the export lists them by theme and stage in Persian @page`
5. `"play from here" moves every clip of the theme to that stage @page` (each `currentTime` within 2 s of its stage time)

No `[R#]` or `[SECRECY:*]` tags: this step changes no rule and nothing a client receives. Test 1 and 2's role check
mirrors acceptance 4, and its junit goes outside `reports/`.

## `scripts/checks/S21.sh` (frame of `S15.sh`; the global checks already ran typecheck, lint, vitest, shots)
1. Unchanged since the base commit: `playwright.config.ts`, `tests/e2e/`, `tests/shots/`, `tests/fixtures/`, `src/`,
   `assets/`, `content/` except `review.json`, `scripts/` except the two files above and `checks/S21.sh`,
   `.gitignore`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `tsconfig.json`, `package-lock.json`.
   `package.json` equals the base apart from `scripts.review` with exactly that value.
2. No Persian letter and no `http(s)://` or `ws(s)://` address (except `127.0.0.1`, `localhost`, `www.w3.org`, `${`) in
   `scripts/review/*.mjs`, `tests/review/*.ts` or `playwright.review.config.ts`.
3. `content/review.json`: its `stages` keys equal the ids in `tests/review/stages.ts` (Node 24 imports the `.ts`),
   and each stage has `label_fa` and `hint_fa`. Every key `page.mjs` reads exists (grep of `L('…')`).
4. `caffeinate -d -i -u npm run review` exits 0. `build/review-junit.xml` holds titles 1 and 2, as a literal list,
   passed.
5. For `b` and `a`: `videos/{god,phone-1,phone-2,screen}.webm`, each over 10 KB and starting with the bytes
   `1a45dfa3`. `stills/<nn>-<stage>-<screen>.jpg` for every stage × screen, each starting with `ffd8ff`.
   `index.html`, `fonts/Vazirmatn.woff2` and `fonts/OFL-Vazirmatn.txt` exist.
6. `npx playwright test -c playwright.review.config.ts --grep @page` passes. Titles 3 to 5 passed in its junit.
7. `index.html` holds no role `name_fa` from `content/roles.json`. Its `src`/`href` values are relative and exist.
8. Budget: each theme folder ≤ 100 MB, `build/mafia-review.zip` ≤ 200 MB and it lists `review/index.html`,
   `review/b/`, `review/a/`. The measured sizes and run time are printed as `ok:` lines for `verification.md`.
9. `README.md` mentions `npm run review` and `build/mafia-review.zip`.

## Persian strings (`content/review.json`; theme names reused from `fa.json` `theme.a`, `theme.b`)
| Key | Persian text | Shown |
|---|---|---|
| `title_fa` | بازبینی بازی ضبط‌شده | page title |
| `intro_fa` | یه بازی کامل که برنامه خودش روی گوشی‌ها و لپ‌تاپِ شبیه‌سازی‌شده بازی کرده؛ ضبط {date}. | under the title |
| `howto_fa` | هر بخش رو ببین؛ اگه درست بود تیک «اوکیه» رو بزن، اگه چیزی به چشمت خورد بنویسش. آخر کار «خروجی یادداشت‌ها» رو بزن و متن رو بفرست. | under the title |
| `limits_fa` | این ضبط شبکهٔ واقعی، لرزش گوشی و هم‌زمانی تایمر روی گوشی‌های واقعی رو نشون نمی‌ده؛ اون‌ها می‌مونه برای تمرین با گوشی‌ها. | under the title |
| `videoHelp_fa` | اگه ویدیوها پخش نشد، صفحه رو با کروم یا فایرفاکس روی کامپیوتر باز کن؛ عکس‌ها همه‌جا باز می‌شن. | above the clips |
| `theme_fa` | تم: {theme} | theme heading |
| `screen.god_fa` / `screen.screen_fa` / `screen.phone_fa` | کنسول خدا / لپ‌تاپ (صفحهٔ جمع) / گوشیِ {name} | clip and still captions |
| `playAll_fa` / `pauseAll_fa` / `fromHere_fa` | همه با هم پخش / همه رو نگه دار / از این‌جا پخش کن | buttons |
| `ok_fa` / `notePlaceholder_fa` | اوکیه / چیزی به چشمت خورد؟ همین‌جا بنویس… | each stage |
| `progress_fa` | {done} از {total} بخش تیک خورده | page top |
| `export_fa` / `exportHint_fa` / `copy_fa` / `copied_fa` | خروجی یادداشت‌ها / متن زیر رو کپی کن و بفرست؛ یه فایل متنی هم دانلود می‌شه. / کپی کن / کپی شد | export box |
| `exportTitle_fa` / `exportOk_fa` / `exportNote_fa` / `exportEmpty_fa` | یادداشت‌های بازبینی · {date} / اوکیه / نکته: {note} / هنوز نه تیکی خورده، نه یادداشتی نوشته شده. | exported text |
| `noStorage_fa` | این مرورگر یادداشت‌ها رو نگه نمی‌داره؛ قبل از بستن صفحه خروجی بگیر. | warning line |
| `stages.lobby` | لابی / گوشی‌ها با اسم و آواتار میان تو؛ لپ‌تاپ کد و نشونی رو نشون می‌ده. | stage label / hint |
| `stages.role-card` | پخش نقش‌ها / پشت کارت روی گوشی‌ها؛ نقش فقط وقتی انگشت روشه پیدا می‌شه. | stage |
| `stages.intro-night` | شب معارفه / گوشی‌ها تاریک و ساکت؛ خدا شب رو قدم‌به‌قدم جلو می‌بره. | stage |
| `stages.day-start` | شروع روز / تیتر روز روی همهٔ صفحه‌ها؛ فهرست بازیکن‌ها روی لپ‌تاپ. | stage |
| `stages.turn` | نوبت صحبت / تایمر روی گوشیِ کسی که حرف می‌زنه، روی لپ‌تاپ و پیش خدا یکیه؟ | stage |
| `stages.challenge` | چالش / نوبت اصلی نگه داشته می‌شه و وقت چالش روی گوشیِ چالش‌دهنده می‌ره. | stage |
| `stages.last-ten` | ده ثانیهٔ آخر / رنگ حلقه تو ده ثانیهٔ آخر عوض می‌شه. | stage |
| `stages.phoneless` | نوبتِ بی‌گوشی / تایمرِ کسی که گوشی نداره با اسم و صندلیش روی لپ‌تاپ میاد. | stage |
| `stages.tally` | رأی با دست باز / آرا فقط بعد از این‌که خدا اعلامشون کنه روی لپ‌تاپ میان. | stage |
| `stages.defense` | دفاع / دو نفر می‌رن دفاع؛ هر کدوم تایمر دفاع خودش رو داره. | stage |
| `stages.midday` | خواب نیم‌روز / لپ‌تاپ تاریک می‌شه؛ همه چشم‌بسته‌ان و خدا تصمیم مخفی رو می‌پرسه. | stage |
| `stages.closed-vote` | رأی با چشم بسته / روی لپ‌تاپ هیچ عددی نمیاد، فقط نتیجه. | stage |
| `stages.lottery` | قرعهٔ مرگ / برای هر کدوم یه کارت؛ کارت‌ها یکی‌یکی برمی‌گردن و فقط یکی قرمزه. | stage |
| `stages.card-drawn` | کارت حرکت آخر / کارت فقط روی گوشیِ کسی که کشیده برمی‌گرده؛ بقیه چیزی نمی‌بینن. | stage |
| `stages.card-published` | اعلام کارت / بعد از اعلام خدا، اسم و متن کارت روی لپ‌تاپ میاد. | stage |
| `stages.night` | شب / گوشی‌ها تاریک؛ لپ‌تاپ صحنهٔ شب؛ خدا قدم‌های شب رو می‌زنه. | stage |
| `stages.morning` | صبح / تیتر صبح شمارهٔ روز رو داره و خبرهای شب یکی‌یکی اعلام می‌شن. | stage |
| `stages.day-two` | روزهای بعد / گوشیِ کسی که بیرون رفته فقط فهرست رو نشون می‌ده؛ بازی تند جلو می‌ره تا تموم شه. | stage |
| `stages.win` | خبرِ برد برای خدا / خدا می‌بینه یه تیم برده و خودش «پایان بازی» رو می‌زنه. | stage |
| `stages.end` | پایان بازی / صحنهٔ تیم برنده و نقش همه روی همهٔ صفحه‌ها. | stage |

Each `stages.<id>` row is two keys, `label_fa` / `hint_fa`. No label names a role: S21.sh check 7 needs that.

## Reported, not adapted
1. **`scripts/review/` vs the gate.** The matrix gives S21 `scripts/review/`, and Out of scope forbids "gate
   scripts". `integrity.mjs` counts every `scripts/` file as a gate file. Decision 1.
2. **"Persian labels in a content file" with no `content/` path owned.** Decision 2.
3. **"Reuses the existing full-game flow".** `simple-game.spec.ts` has no challenge, defense, midday, lottery or
   card, and only two browser phones. Every helper drives God through a Node client, so God's clip shows no taps.
   S14 noted that God's midday is client state (`god/Console.tsx`), so God's midday sheet may be missing from his
   clip. The laptop and the phones are unaffected.
4. **Acceptance "timings unchanged"** is not measured. It holds because `playwright.config.ts`, `tests/e2e/` and the
   gate files are unchanged (S21.sh check 1).
5. **Unverified:** WebM playback in Safari on iPhone or Mac. iOS Files may not run the page's script. Duration and
   seeking of Playwright's WebM in Chromium are settled by test 3 on this Mac.
6. **T3 is out of date:** browsers and Playwright's ffmpeg are installed (S15 noted it too).

## Human check
None (V gate). You open the zip once on a computer and say whether it is useful.
