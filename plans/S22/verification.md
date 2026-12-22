# S22 verification

## scripts/verify.sh S22 (final run 2026-12-21 after fix round 1, under `caffeinate -d -i -u`; base f6a9acb)
Exit 0 (the log ends with `PASS: S22`). Real output (the ok and PASS lines of `plans/.gate-verify-S22.log`):
```
ok: integrity (23 changed file(s) since f6a9acb)
ok: toolchain (361 tests passed)
ok: screenshots (141 in plans/S22/shots)
ok: strings-static (239 files)
ok: strings-rendered (141 view renders)
ok: offline (239 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S22: every planned S22 vitest title passed
ok: S22: e2e titles passed in Chromium and WebKit; earlier day cases pass; replaced titles gone
ok: S22: existing test files unchanged but speaking.test.ts and god-day.spec.ts
ok: S22: engine: no speakerGranted refusal, events/commands unchanged, keys.ts only drops speakerGranted, granted only initialised
ok: S22: views: only day.waiting added; no wholesale copy
ok: S22: client: only themes/{a,b}/public/Day.tsx changed; fa.json unchanged
ok: S22: R26 says the new rule; rules.md changed only inside R26
ok: S22: S22 public day shots of both themes keep the roster inside 720 px, clear of the day stage
ok: S22 checks
PASS: S22
```

## Tests failing before the code
Builder, at the base: 11 vitest tests and 6 e2e tests failed before any `src/` change; after the engine change 4 e2e tests still failed
on the laptop panel, and only then were the two client files touched (`plans/S22/tests-red.txt`). After the code all pass (vitest 361/361;
the S22 e2e in Chromium and WebKit).

## Verifier
**Verifier:** PASS (round 2; round 1 also PASS; details in `plans/S22/verifier.md`: R26 rewritten inside R26 only, the engine keeps the pause
and resume of a running or paused long turn, a challenge needs no current speaker, silenced players, defense and a player's own turn are
excluded, no role or private state in any non-God view, no test or check weakened).
**UI review:** round 1 FAIL (the queue pushed the roster off screen in theme B and overlapped it in theme A; an empty-looking panel);
round 2 PASS (`plans/S22/ui-review.md`).

**Human check:** pending (batched into the M4 check). Gate is V(S22). The S14 device check (M4) is still deferred, not done; see
`plans/S14/verification.md`.

## Changed after approval
- Option (a), the user's choice on 2026-12-21: `'speakerGranted'` removed from `ENGINE_KEYS.disabled` in `src/engine/keys.ts` (one line),
  because the existing [UX14] purity test requires every listed key to be returned; `S22.sh` check 5 allows exactly that line; `fa.json`
  keeps the unused string.
- Replaced or changed existing tests (approved in plan "Reported" item 1; reasons in `plans/S22/build-notes.md`):
  1. `tests/engine/day/speaking.test.ts`: deleted `[R26] S granted a challenge to P: Q's icon is disabled "this speaker already granted a
     challenge"` (the old one-grant-per-speaker rule); its `isSpeaker` assertion is covered by the new test 6, its replacement is test 9.
  2. `tests/engine/day/speaking.test.ts`: `[R26] no challenge during defense; one long turn each`: removed the one line that expected a
     challenge before any speaker to be refused (`wrongStage`); every other line stays.
  3. `tests/engine/day/speaking.test.ts`: `[R26] a speaker who left the table grants no challenge; a player who left takes none` renamed
     `[R26] after the speaker leaves the table a challenge can still start; a player who left takes none`; its first assertion now expects
     an accepted challenge holding the speaker's turn in `resumes` (decision 3); the other two assertions unchanged.
  4. `tests/e2e/god-day.spec.ts`: the S13 test about the icons' reasons became `[R26] a challenge pauses the long turn and it resumes with the same
     remaining time on screen; the icons then give the challenge-taken, is-speaker and silenced reasons and send nothing, and C's icon is
     enabled @S22`; the `[C, 'speakerGranted']` row is replaced by "C has no `aria-disabled`".
- Fix round 1 (UI review): the queue panel shows at most 6 names plus a digits-only «+n» row; with no waiting turn the challenge is a single
  «چالش» pill; `tests/shots/run.ts` also writes `layout-b.json`; `S22.sh` check 9 checks roster and stage boxes for both themes.
- `scripts/checks/S6.sh` and `S13.sh` list the replaced test titles word for word, so re-running `verify.sh S6` or `verify.sh S13` now
  fails (planned; the same happened to `S4.sh` after S6).

## Open points
- `/tweak`: `src/client/god/day/Tile.tsx` still has `'speakerGranted'` in `DISABLED_KEYS` and a stale comment; `fa.json` has the unused
  `disabled.speakerGranted`; R25 still says "granted"; the phone hint `player.turn.hint` says the speaker gives the challenge; phones and the God
  tile still name the last speaker between turns; the «+n» queue row could align with the names.
- Rule risk (not new): `SpeakerStarted` replaces any running timer, so God tapping «نفر بعد» during a challenge ends that challenge and any long
  turn it holds; R26 does not forbid it and no test covers it.
- `S22.sh` check 9 covers only the two S22 day shots in theme B; theme B's `public-tv-last10` has no roster in `layout-b.json`.
- The S21 recording must be regenerated (`npm run review`) so the user can see the new behaviour.

**Waived 2026-12-22:** asked again at the close of S18, the user chose "Waive both" for the M4 and M5 device checks. No device session was done; the human check is waived, not done. The pages cut off in the M4 recording (known issues a to d) are still open for `/tweak` or an "M4 review fixes" step. (M4 check; see `plans/S14/verification.md`)
