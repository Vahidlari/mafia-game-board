# S26 build notes

## Built
- `src/client/god/night/Step.tsx`: fast mode no longer advances the mafia step; its button reads the confirm strings
  from the choice the engine will use.
- `god.css`: `.shot-label`. `fa.json`: two new strings and the changed fast-mode hint.
- `tests/e2e/confirm-shot.spec.ts` (titles 1-7) with `s26-helpers.ts`; the three planned edits of earlier tests.
- Shots: `tests/shots/states/confirmShot.ts`, `layout-s26.json`. `run.ts`: `measureContrast` takes an optional element,
  so the label alone is measured. Checks: `scripts/checks/S26.sh`.

## Red first
`tests-red.txt`: the new spec and the three edited earlier tests, run on a build with `Step.tsx`, `god.css` and `fa.json`
taken from the base commit: 16 failed, 4 passed (title 6, the guard, and the morning test, in both browsers). The new
tests were corrected while the code was already written, so the base files were put back for this run and then restored.

## Verify
`scripts/verify.sh S26`: `PASS: S26` (423 vitest tests, 279 shots, e2e in Chromium and WebKit).

## Choices the plan left open
- Title 5 and the shots use paper cards, registered so that seats 1 to 3 (the widest names) are citizens: with automatic
  dealing a wide name could be mafia and have no tile. Title 5 ends each game before the next theme, which is fixed
  after the deal.
- Title 7 plays both void nights in one game (Sleepwalker night, then Final Shot night).

## Reported, not changed
- `god.night.pause` tells God to press «بعدی» on a fake wake. On a Sleepwalker night's mafia step, once a name is
  tapped, the button reads «تأیید شلیک به {name}» instead (as the plan says). The string could be a `/tweak`.
