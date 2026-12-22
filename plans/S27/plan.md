# S27 plan: removing and deleting players

## Summary
**What you get.** In the lobby, a tap on a player opens his sheet with two clear choices: «بیرون از این بازی» (one tap, can be
undone, his profile stays) and the new «حذف برای همیشه» (press and hold for 1.5 s: he leaves the game and his saved profile is deleted).
He disappears from the laptop screen, from your list and from the list the phones show when joining. In the add-player
sheet, the button beside each saved profile now says «ویرایش و حذف» instead of «تغییر اسم», so deleting is no longer hidden.
**What you do.** Approve decisions 1 to 5 (one yes covers all) and read the three Persian strings below.
**What is risky.** Little: two sheets on God's phone, no server or rule change. Deleting a profile cannot be undone, which is
why it always needs the hold.

**Decisions (my pick in bold).**
1. Saved profiles. **One button «ویرایش و حذف» beside each name; it opens the name field and the held «حذف پروفایل», as
   today.** Alternative: a separate delete button on every row; too tight on a phone beside a 12-letter name.
2. Colour. **Only the permanent delete is red; «بیرون از این بازی» becomes an ordinary button**, since it can be undone.
   Alternative: both red, as the first is today; then they look alike.
3. Undo after a permanent delete. **No undo toast appears. If you undo from «رویدادها», the player comes back to this game,
   but his saved profile stays deleted.** Alternative: also bring the profile back; that needs a server change (out of scope).
4. Readability of these two sheets. **Texts of 13 and 14 px become 15 px, the red text gets enough contrast (now 3.5 to
   3.9:1, below 4.5:1), and the games count goes under the name.** Alternative: only change the words; the longer
   button then pushes a long name with a games count off the screen.
5. Finished games. **They keep the deleted player's name and photo (UX17), so his photo file also stays on the laptop.** If he
   comes back later he is a new profile and his games count starts again. No alternative without changing UX17.

## Prerequisites and traced facts (checked 2026-12-22, HEAD `0c8d7c7`)
- S26 has `PASS: S26` and `**Verifier:** PASS` in `plans/S26/verification.md`. No `plans/ACTIVE`, clean tree. Chromium-1259 and
  WebKit-2405 are installed, 11 GiB is free. S28 is already built and shares no path with this step.
- `AddSheet.tsx`: `deleteProfile` exists, held, inside the panel opened by the button that reads `god.profile.rename`. That
  key is used nowhere else in `src/` or `tests/`.
- `PlayerSheet.tsx`: `removePlayer` on one tap. The sheet opens only from the lobby's Players tab, so not after dealing.
- `room.ts`, `deleteProfile`: refuses `unknownProfile`, and `profileInGame` while the player is in an unfinished game. So
  `removePlayer` must come first. `decide` refuses `removePlayer` after dealing (`dealtAlready`).
- Both commands can be sent in one go: the lobby's step key is `<game>:lobby` before and after a removal (`views/step.ts`), so the
  second is not `stale`; the connection keeps their order and resends both after a reconnect. If the first is refused, the
  second is refused too (`profileInGame`) and nothing is deleted.
- `removePlayer` already frees the phone (`syncClaims`); the phone goes back to the join page.
- The undo toast shows only for God's last command. After the pair that is `deleteProfile`, which is not in the game log.
- `HoldButton` (1.5 s) takes `action` for `data-action`. Nothing in `shared/` changes.
- **Trial in a scratch copy** (nothing in the repo was touched), Chromium and WebKit, themes A, B and C, 390×844:
  - The held delete removed the player from God's list, the laptop, another phone's join list and his own phone, and the
    profile was gone. Undo by command brought back the player only; deleting him again worked.
  - With 12-character names (`WWWWWWWWWWWW`, «سسسسسسسسسسسس») and a games count added to the page: name on one line inside its tile, rows 62 px,
    no sideways scroll. Lowest measured contrast of the changed texts 4.98:1.
  - The earlier @S9, @S10 and `history.spec.ts` cases: 92 of 92 passed. Typecheck and lint of `src/client/god` were clean.

**Owned paths:** `src/client/god/`, `src/client/fa.json`, `tests/e2e/`, `tests/shots/`

No gate changes, no new npm dependency, no engine, protocol, view or server change.

## Files and interfaces
- **`src/client/god/PlayerSheet.tsx`**
  - `.remove` loses `btn--reject`; it still sends `removePlayer` on one tap and closes.
  - Below it a `HoldButton` (`btn btn--god btn--reject`, `action="delete-player"`). `onHold`: `removePlayer {playerId}`, then
    `deleteProfile {profileId}` only if `view.profiles` still has that profile (it does not after decision 3's undo), then `onClose()`.
  - Below that the hint `god.player.deleteHold`, always visible. Update the file's header comment.
- **`src/client/god/AddSheet.tsx`**
  - The row's button reads `god.profile.edit`; class `profile__edit`, `aria-expanded` and the panel stay. The panel's
    `HoldButton` gets `action="delete-profile"`.
  - Name and games count are wrapped in one `<span className="profile__who">`; `data-profile` and `data-profile-games` stay.
- **`src/client/god/god.css`** (these two sheets only)
  - `.profile__who`: a column, `min-inline-size: 0`, `overflow-wrap: anywhere`, line height 1.4; the count has no start margin inside it.
  - `.profile__add`: `min-inline-size: 0`, gap and side padding 8 px. `.profile__edit`: 15 px, side padding 8 px, never shrinks.
  - `.hint` and `.sheet__label` in the sheets `add` and `player`: 15 px; in theme C the hint uses `--accent-dim`, as the label does.
  - `.btn--reject` text in both sheets: `color-mix(in srgb, var(--danger) 55%, var(--ink))`; the border stays `--danger`.
- **`src/client/fa.json`**: the strings below.
- **`tests/e2e/remove-player.spec.ts`** (new), `tests/e2e/s27-helpers.ts` if needed. No earlier e2e file changes.
- **`tests/shots/states/removePlayer.ts`** (new) and `run.ts`, God's phone, each in B, `-a` and `-c`, built by commands with
  12-character names (`LONG_NAMES` of `s26-helpers.ts`): `player-sheet` (a player with a phone) and `add-edit` (three free profiles,
  the first one's panel open). `layout-s27.json` covers these six and the existing `add-history` states (`add-history`, `-a`, `-c`): viewport, sheet box,
  sideways scroll (page and sheet), each name's lines and whether it is inside its tile, button heights, texts under 15 px in
  the sheet, and the sheet's contrast measured as in `run.ts` today.

## Tests first (e2e, Chromium and WebKit; 1 to 4 seen failing before the code, 5 and 6 guard what must not move)
The step lists no `R#`, so there are no `[R]` titles.

1. `[UX17] each saved profile in the add-player sheet has a button that says edit and delete; a short press on delete keeps the profile, the hold deletes it from the sheet and from a phone's join list @S27`
2. `[UX17] in the lobby one held action removes a joined player and deletes the profile: the public screen, God's list, the add-player sheet, another phone's join list and his own phone no longer show him; a short press changes nothing @S27`
3. `[UX17] remove from this game takes one tap, leaves the public screen, keeps the saved profile and can be undone from the toast @S27`
4. `[UX17] after delete for good no undo toast shows; undo from the log brings the player back to the game without a saved profile, and he can be deleted again without a refusal @S27`
5. `[UX17] after dealing God has no remove or delete control, and deleting a player's profile is refused @S27`
6. `[UX17] deleting a profile leaves the finished games as they were: the history still lists him by name and role @S27`

Test 3 must fail first on the button's look (no `btn--reject`), as the behaviour exists. Test 2 also checks that the other player
stays on every screen. Test 5 sends `deleteProfile` through the Node God and expects `profileInGame` with the profile still saved.
Test 6 uses `endedBy` and `ctl.restart` of `s17-helpers.ts`, then closes the new game to see the history.

**Secrecy.** No new `[SECRECY:…]` case: no client receives a new field, and deleting works only before roles are dealt or
for people outside the game. `src/views/`, `src/protocol/` and `src/server/` stay equal to the base. The global `secrecy` check still runs.

## New and changed Persian strings
| Key | Persian text | Where shown |
|---|---|---|
| `god.profile.edit` | ویرایش و حذف | God, add-player sheet: button beside each saved profile (replaces `god.profile.rename`, «تغییر اسم», which is deleted) |
| `god.player.delete` | حذف برای همیشه | God, lobby: a player's sheet, the held red button |
| `god.player.deleteHold` | برای حذف نگه دار: از این بازی می‌ره و پروفایلش هم پاک می‌شه. پروفایل دیگه برنمی‌گرده. | God, lobby: the hint under that button |

Unchanged and still used: «بیرون از این بازی», «حذف پروفایل», «برای حذف نگه دار؛ برگشت نداره.»

## `scripts/checks/S27.sh` (titles and strings are read from this plan; each node block ends `|| fail "check crashed"`)
1. `npm run build`, then e2e `--grep "@S27|@S9|@S10|history.spec"`. Titles 1 to 6 pass in both browsers; every earlier case that
   runs passes; at least one @S9, one @S10 and one `history.spec.ts` case ran in each browser.
2. `fa.json`: exactly the three new keys with the table's text, `god.profile.rename` gone; everything else equals the base.
3. Unchanged since the base: `src/` except `src/client/god/` and `src/client/fa.json`; `content/`, `assets/`, `docs/design/`,
   `tests/engine/`, `tests/views/`, `tests/protocol/`, `tests/fixtures/`, `tests/review/`; and every file under `tests/e2e/` that exists at the base.
4. `layout-s27.json`: all nine states and their PNGs exist; viewport 390×844; the sheet is inside the viewport; no sideways
   scroll; every name on one line inside its tile; the edit, remove and delete buttons are at least 56 px high; no text under 15 px;
   contrast at least 4.5:1, except the disabled add button.

## Order of work
New spec, run and saved to `tests-red.txt` → strings → `PlayerSheet.tsx`, `AddSheet.tsx`, `god.css` → tests green → shots →
`scripts/checks/S27.sh` → verify.

## Reported
1. **No contradiction** between the step, UX7, UX8, UX17 and the code. No server change is needed, so nothing is `BLOCKED:`.
2. **Where profiles can be deleted.** Only in a game's lobby, as the step says. With no game open, God must create a game
   first to reach the saved profiles. If you want them on the "new game" screen too, that is a separate step.
3. **WebKit test trap.** After a live resize WebKit keeps the old sheet height and the cancel button cannot be tapped in tests.
   Use `fullHeight()` of `fixtures.ts` (it reloads) before opening a sheet at 390×844.
