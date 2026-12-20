# S12 build notes (2026-12-20)

## State
Art, manifest, `tests/assets/`, `scripts/checks/S12.sh` and the 11 sheets are built. `S12.sh` **fails** on step 4.
Not committed. `scripts/verify.sh` not run. No `plans/ACTIVE` in the worktree.

## Blocker
`[UX8] a new player's photo is shrunk on a canvas to at most 512 px and shows on the phone and the public screen`
(`tests/e2e/player-join.spec.ts:34`) fails in Chromium and WebKit once avatars exist. Line 41 expects
`[data-sheet="new"] img` to match one element (the photo preview); the 16 picker avatars match it too
(Playwright strict mode). The plan foresaw only the "no art" title, so nothing else was skipped or edited.

A temporary copy of the spec with `[data-sheet="new"] .b-photo img` passed that test in both browsers (the copy
was deleted). So the product works and only the locator is stale.

Choice for the user or the coordinator (`tests/e2e/` is not owned by S12):
1. Fix the locator at line 41 as above (recommended: the test keeps its full strength), in S13 or before S12 is
   verified. `S12.sh` then passes step 4 unchanged, with 36 cases.
2. Skip this title by name in `S12.sh` too, and lower "at least 36" to 34. This drops the photo upload from
   S12's run.

## Results
- Failing first: all 10 art tests failed against a stub checker and no art; then 10 of 10 passed.
- `npm test` 332 passed; `npm run typecheck` and `npm run lint` exit 0.
- `S12.sh`: art tests, build, sheets (tint and loading checks, Chromium and WebKit) and shots ok; e2e 34 passed,
  2 failed (the test above).

## Notes
- Redrawn after looking at the sheets: `finalShot`, `psychiatrist`, `samovar`.
- `app-reference-roles.png` is a screenshot of the whole role list (all 14), which is taller than the phone.
- The other items for the user are in `plan.md`, "Reported, not adapted".
