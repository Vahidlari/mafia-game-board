# S1 verification

## scripts/verify.sh S1 (run 2026-12-17)
```
ok: integrity (48 changed file(s) since c3a303a)
ok: toolchain (49 tests passed)
ok: offline (24 source, 0 built files)
ok: S1: package.json scripts and exact versions
ok: S1: no Persian in src/
ok: S1: content/terminal.json
ok: S1: required tests passed
ok: S1: smoke: terminal shows labels, address with port and 6-digit code
ok: S1: smoke: GET / serves its entry
ok: S1: smoke: GET /god serves its entry
ok: S1: smoke: GET /screen serves its entry
ok: S1: smoke: /../package.json is 404
ok: S1: smoke: /ws public view, audience field refused
ok: S1: smoke: caffeinate -dims -w 59284 runs
ok: S1: smoke: server exits on SIGTERM
ok: S1: smoke: caffeinate gone after stop
ok: S1 checks
PASS: S1
```

## Verifier verdict
PASS (independent verifier). Re-ran verify and 49 tests; no secrecy leak; tests not weakened; owned paths
respected; no network loading. Coverage gaps (not failing any criterion): heartbeat not proven wired into the
gateway; no live-server test of a timer reaching its end; PIN-vs-QR pairing test is weak.

## Human check
Done (user, 2026-12-17): Persian terminal text rendered badly in Terminal.app, so all terminal output was switched
to English; the user then reported "all fine". The 10 min battery / 10 min mains keep-awake test result was not
reported separately; the user's "all fine" is taken as covering it.

## Deviations from plan.md
- Terminal text is English, keys have no `_fa` suffix (user decision after the human check). Check 3 of S1.sh and
  tests/protocol/terminal.test.ts now require non-empty values with no Persian letter. `terminal.json` is no
  longer covered by global strings-static.
- Protocol additions beyond architecture: hello.entry, session frame, view.kind 'unpaired', a `frame` kind field,
  close code 4400, 64 KB maxPayload, lock after 10 wrong codes. Architecture doc NOT yet amended.
- `scripts/` added to ESLint ignores. TypeScript pinned to 6.0.3.

## Open
- BLOCKED (gate): `scripts/selftest.sh` fails case "step without checks" because scripts/checks/S1.sh exists.
  Needs a gate change (use an id with no checks file, e.g. S99). Not approved yet.
- Architecture "Protocol" section needs the amendment above (separate session).
- S2 must write Persian text for refusal keys (stale, notAllowed, badCommand, noTimer, timerRunning, timerPaused)
  and the unpaired statuses.
