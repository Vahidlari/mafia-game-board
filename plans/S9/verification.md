# S9 verification

## scripts/verify.sh S9 (run 2026-12-18, last run; base 2727570)
Exit 0. Real output (tail of the log):
```
ok: integrity (46 changed file(s) since 2727570afa)
ok: toolchain (322 tests passed)
ok: screenshots (36 in plans/S9/shots)
ok: strings-static (133 files)
ok: strings-rendered (36 view renders)
ok: offline (133 source, 10 built files)
ok: rules-coverage (34 of 34 rules due)
ok: secrecy
ok: S9: e2e titles passed in Chromium and WebKit
ok: S9: strings used exist in fa.json; data-latin is name or address
ok: S9: fa.json matches the plan tables
ok: S9: net module, engine, views, protocol, server, content and the S8 fixtures untouched
ok: S9: the God shots exist
ok: S9: no role name in the pre-deal and dealt shots
ok: S9: logical CSS only, no Intl digits, no browser dialogs
ok: S9 checks
PASS: S9
```

Earlier runs, for the record:
- First run: `FAIL: S9` on `strings-static` (Persian button names quoted in six code comments). Fixed in round 1.
- One run by the Stop hook after round 2: 1 of 322 tests failed, `[A5] restart mid-timer: the turn still ends on
  time` (`expected 1800000061001 to be less than 1800000061000`). The test is S8's, outside S9's owned paths, and
  was not changed. It passed in the runs before and after. It allows about 1.3 s for a server restart, so it is
  sensitive to load on this Mac.

## Tests failing before the code
41 of 42 S9 e2e runs failed before the code (the one pass, the WebKit strings test, ran after `fa.json` was
written). The tests added in fix rounds 1 and 2 failed before their fixes.

## Verifier
**Verifier:** PASS (re-check after fix round 2: no leak, no weakened test, within owned paths; 25 e2e titles in
Chromium and WebKit; changed nothing).
**UI review:** PASS after fix round 2 (first review FAIL: digit separators read as zero, clipped lists, a crowded
intro-night end screen, wrong side counts during paper registration). All 26 `god-*` shots viewed.

**Human check:** pending (batched into the M2 check). Not yet tried on a real phone.

## Deviations from plan.md
- The deal-undo hint about phones shows only with automatic dealing and at least one claimed phone; otherwise the
  plain "done" toast. The hold is still needed for every deal.
- Side counts are hidden until paper registration is complete (the plan said "night only").
- At the end of a manual intro night, mismatch chips open player tiles so God can fix them.

## Open points
- UI polish: intro-end tiles lack the seat number; the citizen-role fade is close to the chips; empty gap in the
  menu sheet; empty lower half on create, with a faint theme A preview.
- The setup and end-of-intro screens scroll on a real iPhone 13 browser (shots are 390x844).
- On an intro night with automatic dealing, releasing the show-role card returns to a console that lists the
  mafia and their roles (allowed by UX8).
- A claim made while God's page is closed shows only as the phone mark.
- The `[A5]` timer test is load-sensitive (above).
