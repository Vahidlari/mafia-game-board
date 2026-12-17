# S2 verification

## scripts/verify.sh S2 (run 2026-12-18, after review round 1 fixes)
```
ok: integrity / toolchain (49 tests passed) / screenshots (22 in plans/S2/shots)
ok: strings-static (53 files) / strings-rendered (22 view renders) / offline
ok: S2: build and the three pages / e2e titles passed in Chromium and WebKit (36 tests, 0 failures)
ok: S2: package.json exact versions, no nosleep / no sound APIs / keepawake.mp4 small, video-only
ok: S2: fonts and licences / theme tokens match ux-spec / strings used exist in fa.json
ok: S2: logical CSS only / net module, protocol and server untouched
ok: S2 checks
PASS: S2
```

**Verifier:** PASS (independent verifier, 2 rounds; round 2 re-ran verify, found no leak, no weakened check,
owned paths respected, 50 Persian keys match the plan table exactly).
**UI review:** PASS (round 2; round 1 FAIL with 11 findings, all fixed).
**Human check:** done (user, 2026-12-18: "take it as done"). The user's messages in this session only reported
the God login and a question about how players open their pages; per-phone-model and per-browser results for
steps 2 to 6 (timer agreement, lock/unlock recovery, 5 min keep-awake, hotspot fallback, second-God approval) were
NOT reported, so none are recorded here. Architecture facts 1, 2, 3, 9 are therefore not independently settled by
numbers; S14 re-checks fact 3.

## Deviations from plan.md
- `tsconfig.json` added to owned paths (`"jsx": "react-jsx"` only), `scripts/checks/armed` and `S2.sh` extended as planned.
- Tests were written after the screens, not before; review.spec.ts tests for the code box and the 20 px rule were
  seen failing before their fixes; the font and action-bar tests were not (action-bar test may not have caught the
  original cut-off).
- `playwright.config.ts` has `outputDir: 'reports/playwright'`; extra `--ring` token and per-theme tokens
  (`--dot-open`, `--field-bg`, `--btn-primary-*`, ...) added.
- Ended-timer shot uses a server restart with clock moved 61 s.

## Open (for /tweak or later steps)
- Theme C timer digits unevenly spaced; refusal toast covers the page title for 3 s; `/screen` on a phone has the
  timer below the fold; player/God pages at 1280 px keep phone-sized text; `public-tv-waiting` shot shows two Gods;
  theme C frame is a plain rectangle until the theme step.
- God page does not show the player address; terminal text is English so the address line is easy to miss.
- `scripts/checks/S1.sh` check 2 fails if re-run now that `src/client/fa.json` exists (global strings-static is the rule).
- Architecture "Protocol" amendment from S1 still pending (separate session).
- Sync test cannot catch clock-offset errors (single host clock).
