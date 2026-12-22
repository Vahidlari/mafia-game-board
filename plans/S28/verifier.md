# S28 verifier, round 1 (verifier report, written by the coordinator)

**Verifier: PASS.** No blocking findings; four Low or Info notes. The verifier ran the real server (`node src/server/main.ts`) in a pseudo-terminal on port 18231 with a temporary data folder, pressed `g` and Ctrl+C (it stopped, the port was freed), and ran `terminal.test.ts` and `pairing.test.ts` in a scratch copy (14 of 14 passed) with four deliberate breakages. It did not run netcheck or the no-network case live (they rest on the tests, the gate's netcheck run and the build notes), and did not scan a QR code with a phone.

## Acceptance and decisions
1. Three labelled groups: PASS (`src/server/app.ts:175-189`): players (address, QR), shared screen (address), God (address, QR, 6-digit code), each under its own label.
2. Screen address: PASS. Built from `joinUrl` (`app.ts:182`), so host and port cannot differ (seen: `http://192.168.2.100:18231/` and `.../screen`); the gate fetched `/`, `/screen` and `/god` in both modes.
3. Keys and order pinned, the rest unchanged: PASS. `pairUrl`, the `g` handler and the `codeLocked` and `godPaired` lines are not in the diff; `printPairing` only had its row loop moved into `printQr`; the other 22 texts are identical.
4. README matches the terminal: PASS.
Decisions 1 to 4 as approved: the first label reads exactly "Players' address; open this on the phones:"; order players, screen, God with an empty line before each group; netcheck prints the same full list after `modeNetcheck`; no network prints it on 127.0.0.1 after `noNetwork`. No unfilled placeholder, no Persian.

## Safety
Nothing new reaches a client (protocol, gateway, sessions and the static handler are untouched). The pairing URL is built in one place (`app.ts:99`) and appears only inside God's QR code; the code is printed once at start and once per `g`; the new `/god` line carries no code and no new log or error prints it. Two QR codes: the separation is adequate (the screen group and several text lines sit between them, each code has its own label directly above), and the README sentence helps.

## Tests
The only change to an existing test is three added entries in the pinned key list; no line removed; `pairing.test.ts` and `connection.test.ts` unchanged. New tests 1 to 3 and the key-list test were red first; the fourth (`g` key) passed before the change because it pins existing behaviour, as the plan says. Breakages caught: a wrong screen path, a missing empty line before God, a players' QR pointing at `/god` (tests 1 to 3), an address printed on `g` (test 4). Over 900 host, port and code combinations, God's QR first row (used by `pairing.test.ts`) never matched the players' QR.

## Findings
1. **Low, acceptable:** two blank-looking rows before the shared screen group: one is the approved empty line (`app.ts:180`), the other is the QR renderer's last row (colour codes only); God's QR already ended this way.
2. **Low, from the approved design:** `README.md:18` says phones may scan the players' code in the terminal, while `README.md:26` says to show the terminal only to God. In a 24-row window only God's QR is in view at start. Optional fix: one README clause in Start saying players use the lobby QR on the shared screen.
3. **Info:** `docs/plan/implementation-plan.md:181` (D8) still says terminal lines are Persian (outside this step's owned paths; the plan already reports it).
4. **Info:** the block is about 50 rows; the README tells the reader to scroll up.
