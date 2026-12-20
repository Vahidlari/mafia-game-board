# S10 verification

## scripts/verify.sh S10 (run 2026-12-20, last run, under `caffeinate -d -i -u`; base 3069b95)
Exit 0. Real output (tail of the log):
```
ok: integrity (45 changed file(s) since 3069b95848)
ok: toolchain (322 tests passed)
ok: screenshots (50 in plans/S10/shots)
ok: strings-static (158 files)
ok: strings-rendered (50 view renders)
ok: offline (158 source, 13 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S10: e2e titles passed in Chromium and WebKit
ok: S10: strings used exist in fa.json; data-latin is name or address
ok: S10: fa.json matches the plan table; earlier keys unchanged
ok: S10: net module, God, themes a and c, engine, views, protocol, server, content, assets and earlier fixtures untouched
ok: S10: the phone and laptop shots exist
ok: S10: no role name where none belongs; no six-digit run on the laptop
ok: S10: no command sent from player, public or theme B code
ok: S10: logical CSS only, no Intl digits, no browser dialogs
ok: S10 checks
PASS: S10
```

Earlier runs, for the record:
- 2026-12-18, first run: PASS.
- 2026-12-20, run by the Stop hook on the same tree: 13 WebKit e2e tests timed out (`waiting for element to be
  visible, enabled and stable`); Chromium passed. The Mac's display was asleep. With the display kept awake by
  `caffeinate` they all passed; no test or check was changed.
- 2026-12-20, next run: `npm run shots` failed, `player-phone-night: Vazirmatn did not load from the server`. A
  race: the night screen has no text, so the font was often never requested. Fixed in the shot states
  (`tests/shots/states/font.ts`); the check in `tests/shots/run.ts` is unchanged.

## Tests failing before the code
All 17 S10 browser tests failed in Chromium before the code; the 2 browserless ones failed to load.

## Verifier
**Verifier:** PASS (no role leak in code or tests; no weakened test or check; also re-checked the shot-state fix;
changed nothing).
**UI review:** PASS (all 25 `player-*` and `public-*` shots viewed; no role shown where it should not be).

**Human check:** pending. Deferred by the user on 2026-12-20 ("Defer it to a later time. I am currently remote and can't check it. Keep asking me when prompted you for later steps"); S11 to S13 were started without it. Ask again at later steps until it is done. S10 ends M2 (gate H(S10)). Checklist:
`plan.md`, "M2 device check". It also covers the checks batched from S3 to S9.

## Deviations from plan.md
- The phone header shows no day number during the day: `PlayerView` has none, and views are outside S10 (S11).

## Open points
- After dealing, any phone can claim an unclaimed player, including one without a phone, and see that role
  (S8 behaviour; God gets a hint). Decide before real games.
- The role guide page shows the player's own role without a hold, also after backgrounding and reload (decision 2).
- No e2e test hides the card on backgrounding; check it on the phones (checklist step 6).
- UI polish: the dealt header is small; names and seat numbers on the laptop are small across a room; the role
  name is small inside the placeholder card frame; the dealt laptop screen repeats one line; lobby arch corners.
- The WebKit e2e tests need the Mac's display awake.
- Not tried on a real iPhone (camera photo, emblem tinting).
