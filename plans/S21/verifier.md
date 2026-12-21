# S21 verifier

Written by the coordinator from the verifier agent's report (read-only; judged on the gate log, the diff from `3eee23d`, the code,
tests, `build-notes.md`, the produced `build/review` files, sample stills and three frames extracted from the clips with a
read-only ffmpeg probe; nothing re-run).

**Verifier:** PASS

- Diff from base: tracked changes only `README.md` (+12 lines) and `package.json` (only `scripts.review`); `package-lock.json`
  unchanged; the 11 untracked files are inside the owned paths or `plans/S21/`. `playwright.config.ts` still has `testDir:
  'tests/e2e'`, so the review specs stay out of `npm run e2e`. No test, check or npm script weakened.
- Gate: every check ok, 349 vitest, rules-coverage 34/34, secrecy ok, the S21.sh checks ok; run 190 s; theme b 45424 KB, theme a
  49484 KB, zip 91318 KB.
- Tests 1 to 5 are real: the recorder waits for each screen's marker before a still; the role check collects every textContent
  change from load (phones may hold only their own card and role name, the laptop none, before `end-game`); the page test aborts
  every non-`file:` request and checks each video plays and each image loads; ticks and notes survive a reload; "play from here"
  moves all four clips (the test allows 2.2 s where the plan says 2 s). `tests-red.txt` shows real failures first.
- Persian strings: all 64 values in `content/review.json` are verbatim from the plan table and the 20 stage rows match.
- Decisions 1 to 10 hold. Seed 21 deals the same roles and the same lottery in both themes. All 20 stages × 4 screens in both
  themes (80 stills each); the clips match the stage times.
- Offline: `index.html` has inline CSS, JS and data, no `fetch`, no http address; every src and href is relative and exists; a
  missing label key exits 1.
- Secrecy: `index.html` and the file names hold no role name; stills show a role only on the player's own role card and the end
  scene; the laptop shows none before the end; God's clip shows roles from the introduction night on (his own console, allowed).
  Residual: the automatic role check reads text only; the video was not scanned frame by frame. No leak found.
- The two engine facts that differ from the plan wording (God cannot send `timerElapsed`, so the real timers run; the loop stops
  on `winCheck`, with `over` still asserted) do not change what the user sees.

Minor (none blocks): README says "about 12 minutes" but the run is about 3 minutes; `build-notes.md` has sizes from an earlier run;
test 5 allows 2.2 s; `callMayor` errors are swallowed; the day-two hint says the eliminated phone "only shows the list" though it
also shows the banner and its own card back. The quick days take ~0.2 s of clip time (the reviewer sees day 2 start, then the win).

Product issues the recording reveals (not S21 faults): (a) laptop at 1280×720, card-published: the card's name and text are below
the bottom edge (`b/stills/15-card-published-screen.jpg`); (b) the eliminated phone 1 still shows «روز ۲» at the win stage while
the laptop shows «روز ۳» (`b/stills/19-win-phone-1.jpg`); (c) the eliminated phone 2 shows a stale «نوبتِ سارا» banner during the
last-move card (`14-card-drawn-phone-2`, both themes); (d) God's midday sheet is absent from God's clip, as the plan predicted
(`11-midday-god.jpg`).
