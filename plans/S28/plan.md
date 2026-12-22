# S28 plan: the terminal lists every address

## Summary
**What the user gets.** `npm run start` prints three labelled groups, in this order: the players' address with its QR
code, the shared screen's address, and God's address with the QR code and the 6-digit code. Nobody has to know to add
`/screen` or `/god` any more. The README says the same as the terminal.
**What the user must do.** Answer decisions 1 to 4. Before the build starts, close the tweak that is still marked as
running (see Prerequisites). After the build, run `npm run start` once and read the terminal. There are no new Persian strings:
terminal text is English since the S1 human check.
**What is risky.** (1) The terminal now shows two QR codes. God's code works for whoever scans it first, so a guest who
scans the wrong one becomes God. The shared screen's group sits between the two codes, each code has its own label, and
the README says to show the terminal only to God. (2) The block grows from about 27 rows to about 50, so in a short
window the players' group scrolls out of view. God's group is last because its code is the one needed from the terminal;
players normally scan the lobby QR code on the shared screen.
**What I need decided (my pick in bold).**
1. The label of the first address. **Change "Game address; open this on the phones:" to "Players' address; open this on
   the phones:"**, because with three addresses "game address" no longer says whose it is. This is the only existing
   line whose words change. The alternative is to keep the old words. The step's acceptance says every earlier line is
   still printed, so approving this pick means that line is still printed, reworded.
2. Order. **Players, shared screen, God**, with one empty line before each group. The alternative is God first, which
   puts God's QR code out of view in a short window.
3. Network check mode (`npm run netcheck`). **Print the same full list**: its demo has a player page, a shared screen
   and a God page at the same three addresses, and its purpose is to try them all on the venue's Wi-Fi. The alternative
   is the full list only for the real game.
4. No network. **Print the same list with `127.0.0.1`, after the existing "not on any network" line**, as happens today
   for the game address and God's QR code. Phones cannot open these addresses, and the line above says what to do. The
   alternative is to hide the QR codes, which adds a special case for a state the owner has to fix anyway.

## The output
Placeholder host `192.168.2.100`, port `8080`. A QR code is 15 rows for players and 17 rows for God.

```text
Game server started.
                                                     (empty line)
Players' address; open this on the phones:
http://192.168.2.100:8080/
Or scan this code with a player's phone:
<QR code of http://192.168.2.100:8080/>
                                                     (empty line)
Shared screen's address; open this on the laptop:
http://192.168.2.100:8080/screen
                                                     (empty line)
God's address; open this on God's phone:
http://192.168.2.100:8080/god
God, scan this code with your phone camera:
<QR code of http://192.168.2.100:8080/god#pair=123456>
Or type this 6-digit code on the God page:
123456
This code works only once.
If God's phone is lost, press g for a new code.
To stop the server, press Ctrl+C.
While the server runs, the laptop and its display will not sleep.
```

- The lines that can appear after "Game server started." (network check mode, resumed game, bad files, sessions reset,
  no network) keep their place and order, above the first empty line.
- There is no empty line after "This code works only once.": God's QR code, the code and the last lines are then 23
  rows, so they still fit a 24-row window, as today.
- `g` stays exactly as it is: "New God code:", then the QR code, the 6-digit code and "This code works only once.".
  Those lines already carry their labels, and the addresses have not changed since the start.

## Prerequisites checked on disk (2026-12-22)
- S24 is built and verified (`plans/S24/verification.md`; plan line 1 says S24). S28 depends only on S24, so it can be
  built before S25 to S27.
- **The tree must be clean before the build.** While this plan was written, `src/client/god/StartSeat.tsx` and
  `tests/e2e/god-morning.spec.ts` held someone else's uncommitted tweak; it is now committed (`5154773`).
  `plans/ACTIVE` still said `tweak` at the last look. The tweak must be closed (that file gone) before S28 starts. Any
  uncommitted file outside the owned paths fails the integrity check, so commit it or set it aside first.
- `src/server/app.ts:163-176` prints the block; `printPairing` (59-65) is shared by the start and the `g` key. `joinUrl`
  ends in `/`. The server maps `/`, `/god` and `/screen` to the three pages (`src/server/http/static.ts`), in both modes.
- `qrTerminal` (`src/server/qr.ts`) already renders any address as text. No new dependency.
- Other readers of the terminal output, all still valid:
  - `tests/protocol/pairing.test.ts` finds God's QR code by its first row. Rendered for 5 hosts, 2 ports and 20 codes
    each, the players' QR code is always narrower (27 columns against 31), so its first row never matches God's.
  - `connection.test.ts` reads only the `npm run build` line. `game-commands`, `history` and `reveal` look for lines
    this step does not change.
  - The test server, e2e, shots and review helpers read the code as a line of exactly six digits. No new line is one.
  - `scripts/checks/S1.sh` reads the labels from `content/terminal.json`, so the reworded label does not break it.
- `terminal.test.ts` and `pairing.test.ts` pass today (10 tests, run while planning).

**Owned paths:** `src/server/app.ts`, `src/server/terminal.ts`, `content/terminal.json`, `tests/protocol/terminal.test.ts`, `README.md`

This is the matrix row as it stands; no extra test file is needed. No gate changes.

## Files to change and interfaces
- `content/terminal.json` and `TERMINAL_KEYS` in `src/server/terminal.ts`: three new keys, placed after `address`, and
  the reworded `address` (decision 1).

  | Key | English text | Printed |
  |---|---|---|
  | `address` (reworded) | Players' address; open this on the phones: | above the join address |
  | `playersQr` (new) | Or scan this code with a player's phone: | above the players' QR code |
  | `screenAddress` (new) | Shared screen's address; open this on the laptop: | above `<join address>screen` |
  | `godAddress` (new) | God's address; open this on God's phone: | above `<join address>god` |

  None has a placeholder. The other 22 texts stay byte for byte the same. The header comment of `terminal.ts` still
  holds; the one of `app.ts` ("address, God QR and code") is updated.
- `src/server/app.ts`: only the terminal block and the QR printing change.
  - The row loop of `printPairing` moves into a small `printQr(term, url)`, used by `printPairing` and the players'
    group. What `printPairing` prints does not change.
  - The screen and God addresses are built from `joinUrl`, so the host and port cannot differ. `pairUrl` stays.
  - Empty lines are `term.raw('')`.
- `README.md`:
  - **Start**, the numbered list becomes the three groups in the printed order: (1) players: the address, for example
    `http://192.168.2.100:8080/`, and its QR code, with today's sentences about the Wi-Fi and the port; (2) the shared
    screen: `http://192.168.2.100:8080/screen`, opened on the laptop; (3) God: `http://192.168.2.100:8080/god`, the QR
    code that opens the page and pairs the phone, and the 6-digit code to type there instead; the code works once.
  - Two sentences after the list: in a short window, scroll up for the players' address; show the terminal only to God,
    because whoever scans God's QR code first becomes God.
  - **Game night checklist**, four lines: "read the game address, the QR code and the 6-digit code" becomes the three
    addresses and the 6-digit code; the shared screen line says to open the shared screen's address from the terminal
    (it ends in `/screen`); God's phone scans God's QR code, the last one in the terminal, or opens God's address and
    types the code; players open "the players' address" instead of "the game address".
  - Nothing else in the README changes.

## Tests first
All in `tests/protocol/terminal.test.ts`. Nothing a client receives changes, so there are no new secrecy cases, and the
step lists no `R#`. The new tests start the server directly with a fixed `lanAddress`, port 0 and their own temporary data
folder, so they do not depend on this Mac's network.

1. `[D8] the terminal lists the players, the shared screen and God in order, each address under its own label`
2. `[D8] network check mode lists the same addresses after its own line`
3. `[D8] without a network the same list uses 127.0.0.1, after the noNetwork line`
4. `[D8] the g key prints only a new God code, not the addresses`

- Test 1 runs the game room and compares every line from `started` to `quit` with the full expected list, both QR codes
  and the empty lines included. It also checks that no `{placeholder}` is left.
- Test 2 is the same list with `modeNetcheck` after `started`. Test 3 passes `lanAddress: null`.
- Test 4 compares every line printed after the key press. It passes before the change too: it pins what must not change.
  Tests 1 to 3 must fail first; the red run goes to `plans/S28/tests-red.txt`.

**Existing tests.** Only the key list in `terminal.json holds every planned key, ...` changes: it gains `playersQr`,
`screenAddress` and `godAddress`, because it pins the exact set. Its checks for empty text and Persian letters then cover
the new keys. The first `[D8]` test (order, QR rows, code, no placeholder) and the busy-port test stay as they are.

## Contents of `scripts/checks/S28.sh`
Same frame as `S24.sh` (base from `plans/ACTIVE`, `fail`, `ok`, `report`). Every node block ends with
`|| fail "check crashed"`. Test titles and label texts are read from this plan, so the script holds no Persian and no
second copy. Not repeated here: types, lint, vitest, shots, strings and owned paths, which the global checks cover.
1. Titles 1 to 4 and every test title of `terminal.test.ts` and `pairing.test.ts` at the base commit passed in
   `reports/vitest.xml`.
2. `terminal.test.ts` against the base: no removed line. `pairing.test.ts` and `connection.test.ts` are unchanged.
3. `content/terminal.json` against the base: exactly the three new keys, the four texts of the table above, every other
   text identical, no Persian letter.
4. The real server (`src/server/main.ts`), once in each mode, with a free port, a temporary `DATA_DIR` and a temporary
   `DIST_DIR` of three marker pages, as in `S1.sh`: the four labels are printed in order; the line after `screenAddress`
   is the players' address plus `screen` and the line after `godAddress` is the same plus `god`; the paths of the three
   printed addresses, fetched from `127.0.0.1`, return the matching marker page. The script stops only the server it
   started and removes its temporary folder.
5. `README.md`: the Start section names the players', shared screen and God addresses in the printed order, and "game
   address" is gone from the Start and checklist sections.

## New or changed Persian strings
None.

## Reported
1. **D8 is out of date.** `docs/plan/implementation-plan.md` D8 still says the terminal lines are Persian with `_fa` keys
   and rejects English. They are English by the user's decision after the S1 human check
   (`plans/S1/verification.md`), and the S28 section asks for English. This plan follows the later decision. D8 is only
   in the implementation plan, not in `architecture.md`, and `CLAUDE.md` ("all user-facing text is Persian") does not
   name the exception either. None of these files is owned here; the user may want D8 corrected.
2. **"New for each game" is not what the server does.** `architecture.md` A10 and `ux-spec.md` (the laptop section) say
   the terminal prints a God QR code and PIN for each new game. The code makes one only at the start and on `g`. Changing
   the God code is out of scope for S28, so this stays as it is.
3. The overview diagram in `architecture.md` (line 24) says "terminal: address, God QR + PIN". It will be incomplete, not
   wrong, after this step.
