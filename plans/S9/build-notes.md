# S9 build notes

## Evidence
- Failing first: 42 runs before the code, 41 failed. The one pass was the strings test in WebKit, which ran after
  `fa.json` had already been written; the same test failed in Chromium.
- `scripts/checks/S9.sh`: all 7 checks ok. typecheck and lint clean; vitest 37 files, 322 tests passed.
- `--grep @S2` (both browsers): 36 passed.
- Shots: 36 images in `plans/S9/shots/` (git-ignored). `scripts/verify.sh S9` was not run.
- Nothing to arm: every global check is already in `scripts/checks/armed`.

## Choices made inside the plan
- End of the intro night with manual dealing: the mismatch chips are buttons, and the tiles for the chosen (or
  first) issue show under them. Without this God could not fix a mismatch once the steps are over.
- On an intro step, "not yet registered" chips show only for the current role; at the end all chips show.
- The undo toast has a reserved slot above the bottom button, so no button moves or is covered.
- Settings tab: refusal and warning chips sit directly above «تأیید تنظیمات».
- The add and save buttons are disabled while the name field is empty.

## Fix round 1
- `strings-static`: six comment lines quoted Persian button labels; they are now in English.
- The deal-undo hint («نقش‌ها رفته روی گوشی‌ها…») shows only with automatic dealing and a claimed phone; otherwise
  the toast says «انجام شد.». The hold stays for every deal. Two new tests (manual with a phone, automatic with
  none) failed first in both browsers; the existing deal-undo test now joins one phone before dealing.

## Fix round 2 (screenshot review)
- Middle dot: no string changed. `god/Parts.tsx` splits `god.setup.count` and `god.ribbon.sides` on « · » and draws
  a spaced rule; the intro tile labels use the same.
- The scroll area reaches the bottom block (the empty toast slot takes no room) and fades at its lower edge. Sheets
  render on `document.body`, so the fade's mask does not trap them.
- Setup: compact chips and four mafia roles per row, so the citizen roles show under their heading.
- End of a manual intro night: the unregistered roles are one chip (`registration.roleMissing` with the role names
  joined by «،») that unfolds on tap; tiles and start seats are four per row.
- Ribbon side counts are hidden until paper-card registration is complete.
- Night, theme B: «next» and chosen tiles use the mockup turquoise.
- New tests (ribbon counts, end-of-intro chip, setup roles in view) failed before the change; the `[UX13]` test now
  follows the game to theme c and back, and failed with the theming undone.
- The shots and the two on-screen tests use 390x844. A real iPhone 13 browser shows about 664 px of height; there
  the setup and end-of-intro screens scroll.

## For the product manager
- Before the first view arrives, every page still shows the netcheck title (`Shell.tsx`, from S2).
- Photo resizing passed in Playwright's WebKit; it has not been tried on a real iPhone.
