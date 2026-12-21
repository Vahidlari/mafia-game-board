# S21 build notes

Real `npm run review` (both themes, this Mac, caffeinate): exit 0, run time 189 s (191 s inside S21.sh).
Sizes: theme b 43.1 MB, theme a 47.7 MB, `build/mafia-review.zip` 87.7 MB (S21.sh: 44888 KB, 49608 KB, 90944 KB).
Budget of decision 6 (100 MB per theme, 200 MB zip) holds at 25 fps and 2 s pauses, so the fallback (15 fps, 1 s) was not used.
Each theme: 4 WebM clips (about 36 MB), 80 JPEG stills (about 7.7 MB), 20 stages.

Own checks run: `tsc --noEmit`, `eslint tests/review playwright.review.config.ts`, `vitest run` (349 passed),
`npx playwright test -c playwright.review.config.ts --grep @record` and `--grep @page` (3 passed), and `scripts/checks/S21.sh` (all ok).
`scripts/verify.sh` was not run (coordinator).

Deviations and facts found while building
- God cannot send `timerElapsed` (refused `notAllowed`); the script lets the timers run out on their own.
- Engine stage `over` means the day is finished, not that a team won; the quick days stop on `winCheck`.
- The server is built by `tests/review/recorder.ts` (seed 21) because the e2e `srv` fixture takes no seed outside fixture games.
- `tests/review/page.spec.ts` writes its Persian test note with `\u` escapes so that no Persian letter sits in `tests/review/`.
- God's clip follows the server state; the script drives God over the Node client, so no taps show (plan, Reported 3).
- `plans/S21/tests-red.txt`: the tests before the recorder, `content/review.json` and the page existed.
