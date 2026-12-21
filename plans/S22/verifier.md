# S22 verifier

Written by the coordinator from the verifier agent's report (read-only; judged on the gate log, the diff from `f6a9acb`, the code,
`reports/vitest.xml` and `reports/e2e.xml` (0 failures), `tests-red.txt` and `build-notes.md`; nothing re-run). Round 1.

**Verifier:** PASS

- Acceptance 1 to 5 pass. `startChallenge` refuses only outside the speaking stage; `challengeDisabled` checks stage, `isSpeaker`
  (via the new `longTurnOf`), silenced, taken; the `speakerGranted` branch is gone. `challengeTimer` pauses a running or paused
  `long` timer into `resumes`, hands a running challenge's `resumes` to a replacing one, otherwise runs alone; `elapseTimer` unchanged.
- Tests in `tests/engine/day/challenge.test.ts` (1 before the first speaker, 2 between turns incl. the last speaker, 3 during a turn,
  4 after the last turn, 5 taken, 6 own turn running/paused/held, 7 silenced, 8 none in defense or votes, 9 a second challenge in the
  same turn, 10 a replaced challenge hands the turn on, 11 to 13 views). Tests 1, 2, 4, 5, 7, 9, 10 were seen red before any `src/` change.
- `rules.md`: 4 hunks inside R26 only (check 8 compares the rest); every example has an `[R26]` test; "Change from spec" updated.
- The four approved test changes (a to d, listed in `build-notes.md`) lose only the replaced rule's assertions; no other test or check
  weakened (`purity.test.ts`, helpers, `package.json`, configs, `scripts/` apart from `S22.sh`, `fa.json` unchanged).
- Option (a): `keys.ts` changes by exactly one line (`'speakerGranted'` dropped); check 5 allows exactly that; the [UX14] test untouched.
- Decisions 1 to 6 hold; `granted` stays, only initialised to `[]`; phones unchanged. Client files changed only after the e2e test was
  seen red on the panel.
- Old logs, undo, reconnect: the `ChallengeStarted` payload is unchanged; folds of logged events match the old ones except `granted`
  no longer appended; undo replays the log. `granted` is read nowhere.
- Secrecy: the only new field is `day.waiting` (the player whose long turn is held; who speaks is already public; a silenced player
  cannot own a long timer). No role in it. Player view code unchanged; tests 11 and 12 run `leaks(...)`; e2e asserts no role on the laptop
  and only own role on phones. No leak found.
- Open items: `npm run review` not yet run; `verification.md` must copy the four replaced-test items; client files changed so the UI review
  is required; `Tile.tsx` still has `'speakerGranted'` in `DISABLED_KEYS` and a stale comment, `fa.json` the unused key, R25 still says
  "granted" (tweaks); low rule risk, not new in S22: `SpeakerStarted` replaces any running timer, so God tapping «نفر بعد» during a
  challenge ends that challenge and any long turn it holds (R26 does not forbid it, no test covers it).

---

# Round 2 (after fix round 1)

Written by the coordinator from the verifier agent's report (read-only; judged on the diff from `f6a9acb`, the code, `layout-{a,b}.json`,
the two `day-challenge-alone` shots and the gate log; nothing re-run).

**Verifier:** PASS (round 2)

- Both `public/Day.tsx`: `QUEUE_ROWS = 6`; the screen shows `queue.slice(0, 6)` only when there are more than 7 names; the
  `data-queue-more` row is digits and "+" only (`toFaDigits`); the single challenge pill (`data-challenge-panel`) holds only the title;
  no test or CSS selects `.a-vote` or `.b-vote`.
- `tests/shots/run.ts`: theme A's measurement unchanged; theme B added only into `layout-b.json`; S15's check 12 still holds.
- `S22.sh` check 9 is real: it fails when `layout-{a,b}.json` or an entry is missing, a shot is not 1280×720, the roster is missing or its
  bottom is past 720, or the stage's bottom is past the roster's top. No check loosened (checks 1 to 8 as planned; check 5's `keys.ts`
  exception was approved as option (a)); no tracked `scripts/` file changed; `package.json` unchanged.
- No Persian literal outside `fa.json` (only code comments); `fa.json` unchanged; owned paths respected; no new data reaches a non-God
  client (the queue is `day.queue`, already public). No leak.
- Gap, not a failure: check 9 covers only the two S22 day shots in theme B; a future theme-B overlap in another shot would not be caught;
  theme B's `public-tv-last10` has no roster in `layout-b.json`.
- Open: `npm run review` not yet run; `verification.md` must copy the four replaced-test items; tweaks (`Tile.tsx` `DISABLED_KEYS`
  still lists `'speakerGranted'`, `fa.json` has the unused key, R25 still says "granted"); the «نفر بعد» tap during a challenge is
  still untested.
