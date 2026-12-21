# S16 verifier

Written by the coordinator from the verifier agent's report (read-only; read the diff from `d5d4ffc`, the code, tests, gate log,
`tests-red.txt`, `build-notes.md`, `reports/*.xml`, `layout-c.json` and some shots; nothing re-run). Round 1.

**Verifier:** FAIL (one test gap, a small fix; no leak found)

## Blocking
- Test 10 `[R26]` in `tests/e2e/theme-c-day.spec.ts` (line 272) claims two cases it never runs:
  - **Between two turns:** it covers a challenge before the first speaker and one during A's turn, never a challenge after a turn ended and
    before the next speaker starts (R26 example: P's timer runs alone, nothing resumes). The theme B test in `challenge-any-time.spec.ts`
    covers it with `next-speaker`, waits for the long turn to end, then runs `alone(Q)`.
  - **Highlight on a paused timer:** the title says the highlight goes only on the owner of a running timer, but no paused case is checked
    (S14 N2); it also never checks that the «چالش» pill goes away when the challenge ends.
  The code handles these (`Day.tsx`: `running` needs `endsAt` and no `pausedRemainingMs`; `waiting` only from `day.waiting`), but a break
  would not fail the test. Fix: add the between-turns part (a short long turn, then a challenge after it ends: pill without «توی نوبت»,
  only P lit, nothing resumes) and one `pauseTimer` check that no `[data-speaking]` is left.

## Criteria that hold
- Gate log `PASS: S16`; `reports/e2e-s16-a.xml` 66 tests, 0 failures, 0 skipped, 34 `@S16` cases (17 × 2 browsers); `reports/e2e.xml`
  god-lobby [UX13] passed in both. `tests-red.txt`: 34 of 34 failing for the right reasons; fix round 1 only retitled the 12/20 tests.
- Tests 1-9 and 11-16 test what they claim (fuse ratio within 3 % at two times, ink at 11 s and stamp red at 9 s; reduced motion compared
  with full; 12 and 20 players at 1280×720 with two out).
- Secrecy: C's sets are typed `PlayerLayouts` and `PublicLayouts` (B's props only); public `Night` gets no props; the card face is in the
  DOM only while held and uses `me.ownRole`; roster tags show only `publicRole`; only the end screens show every role; the inquiry shows
  emblems without names; the lottery never renders `redIndex`; the [SECRECY] tests read every DOM text the page ever held. No leak.
- Shells: only the three approved files changed; `{a,b,c}[view.theme]`; `isBuilt` true for all three. Minor risk: no `?? B` fallback (the
  old code had one); safe today (`z.enum(THEMES)`, `isThemeId`), an invalid theme would crash instead of showing B.
- No weakening: the two old e2e tests changed only their C lines; under `scripts/` only the new `S16.sh` and one line each in `run.mjs`
  and `page.mjs`; `game.spec.ts` only the filter and a cast around the frozen `recorder.ts`; `tests/shots` `run.ts` adds `layout-c.json` and
  a `SHOTS_ONLY` filter that runs only when that variable is set.
- Strings: `fa.json` has exactly `public.caseFile` and `player.card.stamp`, text for text; no Persian in `themes/c` or the shells.
- S22 cases, 20 px rule, motion (no `infinite`, no `transition`, longest 2 s delay plus 180 ms, `c-fade` reduced-motion overrides): hold.

## Minor (no block)
- `theme-c-day.spec.ts` line 1 says "Theme A through the day (S15)"; should say C.
- Its [UX1] test hard-codes 'بردی! دمت گرم.' where it should use `t('player.end.won')`.
- `themes/c/player/Join.tsx` `MarkSheet`: sets `data-layout="c"` on the shared `.sheet-layer` and never clears it (C's styles can reach B's sheet
  after a lobby theme change until reload); its comment says "A's styles".
- The plan's `Stamp.tsx` became `Marks.tsx` (name only).
- For the UI reviewer: in `public-tv-day-twelve-c.png` and `public-tv-last10-c.png` the «پروندهٔ شمارهٔ n» tab text looks cut at its top edge;
  the fuse burns toward the right with the spark on the left ("from the inline-start side" can be read either way).

---

# Round 2 (after fix round 2)

Written by the coordinator from the verifier agent's report (read-only; read the diff from `d5d4ffc`, the untracked S16 files, the gate log
(written after the last source edit), `reports/e2e-s16-a.xml` (66 tests, 0 failures, 0 skipped, 34 `@S16` cases), `reports/e2e.xml`
(god-lobby [UX13] passed in both browsers), `layout-c.json` and a shot; nothing re-run).

**Verifier:** PASS (round 2; one minor claim in the notes is false, does not block; no leak found)

- Blocking item fixed: test 10 `[R26]` (`theme-c-day.spec.ts:272-329`) now covers the between-turns case (A's turn runs out, then R's challenge:
  pill without «توی نوبت», only R lit, no `resumes`), the pill and highlight gone when the challenge ends, and a paused timer lighting nobody. It
  would fail if C took the name from `day.speaker`, lit a paused owner, or kept the pill or highlight. Seen red first; passes in both browsers.
- Minors: `t('player.end.won')` used; `MarkSheet` clears `data-layout` and `data-reused` on unmount and its comment says theme C; the tab text
  is no longer cut. **Not fixed:** line 1 of `tests/e2e/theme-c-day.spec.ts` still reads "Theme A through the day (S15)", although
  `build-notes.md` "Fix round 2" says "Line-1 comment fixed" (that note is wrong). Left as a `/tweak` item so the gate-verified tree stays as it is.
- Motion in `c.css`: no `infinite`, no `transition`; the longest run is the end's winner stamp (2 s delay + 180 ms); every thump 180 ms;
  every moving animation gets `c-fade` under reduced motion (the new block at line 2989 is needed).
- `S16.sh` checks 9, 10 and 12 only grew (`day-twenty`); nothing loosened; tolerances match the plan; the tracked diff stays inside the owned
  paths; `fa.json` exactly the two approved rows; no Persian in `themes/c`, the shells or `themes.ts`.
- Deviation: the turn hint stays on C's phone turn screen (check 7 requires every B data hook in C, so plan Reported 4 contradicted its own
  check; recorded) and «بعد از تو» stays out (`PlayerView` has no queue): acceptable.
- Rule risk (wording, not secrecy): the hint «چالش رو با صدای بلند بده؛ خدا ثبتش می‌کنه.» also shows during the speaker's own long turn
  (R26: no challenge during one's own long turn; the group agrees before God starts one). The same text is in A and B (S22 Reported 7): a `/tweak`
  for all three themes.
- Secrecy: no leak. The changed C files use only the props B's screens get; the outcome shows names and the «بیرون» stamp only; roster tags
  show only `publicRole`; roles appear only in the end scene; the card face is in the DOM only while held; [SECRECY] tests 15 and 16 pass in both
  browsers.
