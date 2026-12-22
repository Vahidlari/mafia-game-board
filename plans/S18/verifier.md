# S18 verifier, round 1 (verifier report, written by the coordinator)

**Verifier: PASS** (two medium test gaps, to fix in a fix round; no blocker).

The verifier re-ran `scripts/verify.sh S18` itself: `PASS: S18`, exit 0, all 8 global checks and all 8 S18 checks ok, 20 @S18 titles passed in Chromium and WebKit. Unchanged since 0a38fe5: `fa.json`, `src/client/shared/net/`, `src/client/god/`, content, engine, views, protocol, server. No earlier e2e file changed and no earlier title was lost. No secrecy leak, no Persian added outside `fa.json`, no edit outside the owned paths.

## Decisions 1 to 8
1. Scene timing (test 1, `tests/e2e/motion.spec.ts:49-78`): reads Animation objects, start within 1000 ms, end within 4000 ms, finished within 4500 ms. It failed for real reasons on the old code. It would not catch losing A's new night veil, because A's lamplight still satisfies the night scene (Low).
2. Settle on load (`src/client/shared/motion.ts:21-34`): `useSettle` finishes every animation on the first new view after the link opens. Both shells call it (`PlayerApp.tsx:44`, `PublicApp.tsx:39`); God's console is untouched. Sound.
3. Midday still: `a.css`, `b.css` and C's folder stop their animations on the midday screen; test 2 checks nothing animates there (`motion.spec.ts:142`).
4. «بیرون» stamp: `Polaroid.tsx:12-19`, `audience` defaults to `'player'` (no thump on phones); laptop screens pass `"public"`. Test 5 failed on the old code.
5. Card flips: `CardBack.tsx` is picture only, no text. A and B turn in 600 ms (500 ms on the lottery); C keeps `c-slide` for the last-move and published cards. Tests 4, 7 and 8 check the back is there, holds no text and has opacity 0 after a reload.
6. Lobby line: only `data-lobby-line` added; test 6 compares it with the content file.
7. Reduced motion: final override block per theme (`a.css:1865`, `b.css:1922`, `c.css:3087`); test 3 allows only `opacity`.
8. Contrast (`tests/shots/run.ts:304-311`): measured on every `-c` shot and every `-rm` shot; fixes in a.css, b.css, c.css, `c/tokens.css`.
9. README (`README.md:54-82`): checklist covers all five sections; three stale lines fixed.

## Findings
- **F1 (Medium, test gap)** `motion.spec.ts:123-132`: test 2 reloads the laptop and restarts the server while the midday screen is showing. That screen is still anyway, so the test cannot tell whether `PublicApp`'s `useSettle` works. Removing `useSettle(snapshot)` from `PublicApp.tsx:39` would very likely still pass every @S18 test. Fix: reload the laptop on an animated scene (morning-dead, outcome or end) and assert nothing runs.
- **F2 (Medium, TDD record)**: tests 2 and 3 were red only for reasons unrelated to what they check (test 2: the missing `data-lobby-line` hook; test 3: a later-edited step expected `[data-last-move]` too early). Tests 4 and 5 in theme B were red on a `[data-layout]` locator the phone page lacks. So neither "no animation without God" nor "only opacity" was seen failing. The build notes admit this only for test 6. Fix: show each failing for its real reason (temporarily break the behaviour, record the output) and say so in `build-notes.md`.
- **F3 (Low)**: test 2 stops at `applyVote`; the plan says "a closed vote and the end", but the test never reaches the end.
- **F4 (Low, wording)**: `motion.spec.ts:237,245` use the regex `/^[۰-۹]+$/` (Persian digits). Test code, not user text; but the build notes' claim "the spec holds no Persian" is not strictly true. Correct the note.
- **F5 (Info)**: A and B published cards keep an invisible, unclickable back layer over their text after the turn. Acceptable.
- **F6 (Info, already in the plan's Reported 5)**: the new `key` on the outcome panels makes an undo back into an outcome replay its entry (at most 400 ms, triggered by God).

No leak or rule risk found. The only new client data paths are the `alive` flag (already public), `pick` (rendered only after God's call) and `card` (rendered only where the existing view allows).

---

# S18 verifier, round 2 (verifier report, written by the coordinator)

**Verifier: FAIL.** One Medium finding. Everything else from round 1 is fixed with real evidence. The gate log (PASS, after the shots) was read; no test was run.

## Round-1 findings
- F1 fixed: test 2 now reloads the laptop on the elimination outcome and on the end scene (`tests/e2e/motion.spec.ts:131-143`). With `useSettle` commented out of `PublicApp.tsx` it failed for the real reason, the outcome fade replaying 1358 ms after `applyVote` (`plans/S18/tests-red.txt:1020-1035`; only theme a is shown in full).
- F2 fixed: test 2 (theme b, midday twinkle rule emptied) and test 3 (theme c, lottery faces out of the reduced-motion block) were red for their own reasons (`tests-red.txt:1038-1066`). The notes admit tests 4 and 5 in theme B were never seen red for their own reason (Low, record only).
- F3 fixed: test 2 reaches a closed vote and the end.
- F4 fixed: the regexes use `\u06f0-\u06f9` escapes (`motion.spec.ts:249,257`); 0 Persian characters in the seven new files.

## Findings
- **F-A (Medium, `scripts/checks/S18.sh:215`)**: the contrast allowlist also covers theme-C shots. `-rm` and `day-eliminated` shots are strictly clean (line 214), but `-c` shots are not in the strict branch, so any `-c` shot named under "Open for /tweak" passes. Two pass this way today: `god-phone-end-recap-c` (41 texts, lowest 2.11:1) and `god-phone-add-history-c` (1 text, 1.78:1). Plan check 5 (`plans/S18/plan.md:158`) says `low` is empty in `contrast-c.json` for every entry, and decision 7 says to fix what the measure finds. Round 1 had this strict, so the fix round relaxed a check. The script's own comment (`S18.sh:172-173`) is now stale. Both surfaces sit in `src/client/god/` and `src/client/themes/recap/`, and plan check 2 keeps God's console unchanged. Fix: every `-c` shot strict; fix these two shots, or take them to the user.
- **F-B (Low-Medium, `S18.sh:202,215`)**: shots are matched by name only. The "lowest X:1, N texts" in the notes is never compared, so a new low text on a listed shot passes. The whole-page measure replaced the first-screen measure (`run.ts:337`), so a first-screen regression on a listed shot would also pass.
- **F-C (Low, `S18.sh:202`)**: the list is read from "## Open for /tweak" to the end of the file, not to the next heading. The builder writes the list and nothing limits it to older shots.

## Checked and fine
- B out names (`src/client/themes/b/b.css:485-495`) dim only the avatar; no low entries in `contrast-b.json` for `player-phone-morning`, `player-phone-end` or `public-tv-midday`.
- Six elimination shots exist, each with 0 low, and the shot list and twin-text check include them.
- README lines 65 and 67 fixed.
- All 42 changed or new files are inside the owned paths (apart from `plans/S18/*` and `scripts/checks/S18.sh`); `fa.json` unchanged; no leak, no change in server, views, protocol or net.
