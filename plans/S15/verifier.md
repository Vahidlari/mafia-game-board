# S15 verifier

Written by the coordinator from the verifier agent's report (read-only; judged on the gate log, the diff from `910b3d7`,
the code, the tests, `tests-red.txt`, `build-notes.md` and the shots; no browser run by the verifier). Round 1.

**Verifier:** PASS

- Tests 1 to 13 exist word for word in `tests/e2e/theme-a.spec.ts` and `theme-a-day.spec.ts`, tagged `@S15`; 25 of 26 failed
  first, reduced-motion (WebKit) passed vacuously and was then fixed and re-run red; 26/26 pass in both browsers. They fail if
  the shells always pick B or `isBuilt` is reverted; the ring colours are read exactly.
- Checks 2 to 11 ok; `fa.json` unchanged; no Arabic-script character in `themes/a/`, the shells or `god/themes.ts`; no CSS
  transitions; every moving animation is replaced by a fade under reduced motion; longest scene 3 s; no `infinite`; every
  a.css selector scoped to `.a-*` or `[data-layout='a']`.
- Decisions 1 to 9 match in code (typed tables; own components, reusing only `NewPlayer` and `Reference` in `data-reused="b"`;
  `isMidday` stays in the shell; shot rename `role-card`).
- Earlier tests changed: the god-lobby `[UX13] … @S9` test body (A enabled, C greyed, B pre-selected) is within decision 1; its
  title still says "A and C greyed" and is now wrong (check 5 forbids retitling): `/tweak`. The shot selectors `.b-out` and
  `.b-roster` became `.b-out, .a-out` and `.b-roster, .a-roster`: not weaker.
- Secrecy: every A file compared with its B counterpart after removing class prefixes: the same props, view fields and text.
  Additions are only `data-layout`, `data-phase-title`, `data-out` and `data-reused`, none carrying role, vote or card data. The
  role card face is in the DOM only while held; the last-move card only from `view.card`; the lottery only published picks
  (`redIndex` never in the DOM); roles only when `view.ended`. No new data path. No leak found.
- Minor: S10 and S12 check scripts still test a `card` state for "no role name" and S15.sh check 10 covers `role-card-a` but
  not B's `role-card` (a later check should cover `player-phone-role-card`); test 1 opens one phone though its title says
  "phones"; the S14 device check (H(S14)) is still pending (deferred); reported items 4 (Create preview star) and 6 (ux-spec
  night line) are left for `/tweak`.

---

# Round 2 (after fix round 2)

Written by the coordinator from the verifier agent's report (read-only; judged on the gate log, the diff from `910b3d7`, file
modification times, the code, tests, `tests-red.txt`, `build-notes.md`, `ui-review.md`; nothing re-run).

**Verifier:** PASS (round 2)

- The gate covers round 2 (all 11 S15 checks, integrity, toolchain 349, screenshots, strings, offline, rules-coverage, secrecy).
- No test weakened: round 2 touched no spec, helper or shared test file; `S15.sh` keeps its 11 checks (check 9 adds
  `public-tv-last10-a`; check 10 adds that B's `player-phone-role-card` shows no role name, and its quiet shots allow no role name
  at all). Round 1's `S15.sh` text was not saved, so it was compared with the plan, not line by line.
- Owned paths respected: B, C, shared, server, engine and `fa.json` have an empty diff; round 2 changed only `themes/a/`
  (new `Portrait.tsx`, Ring, a.css, player Join/Turn, public Board/Day/End/Lottery/Morning), `S15.sh` and
  `tests/shots/states/themeA.ts`. The reused NewPlayer sheet is restyled with `data-layout="a"` set on the portalled sheet layer
  in an effect; no B file edited.
- `fa.json` unchanged; no Persian outside it. The new phone ring label uses `` t(`public.timer.${timer.kind}`) `` (a template
  key, not covered by check 2); `public.timer.{long,challenge,defense}` exist for every `TimerKind`.
- Same data as B: the only new field read is `view.lottery` in `Day.tsx` (to hide the outcome once picks exist), already in B's
  Lottery. `Portrait`, the speaker block, the lottery card names and the end `publicRole` read what B reads. Role names appear
  only in the reference pages, the player's own card, the published inquiry emblem and the `end-a` shots.
- CSS: no transitions, no `infinite`, end chain 2.6 s; new rules scoped to `.a-*` or `[data-layout='a']`.
- No leak or rule risk found.
- Minor: `MarkSheet` marks the first `.sheet-layer` (safe while the phone has one sheet); open from round 1: the god-lobby `[UX13]
  @S9` title, S10/S12 `card` state checks, reported items 4 and 6, H(S14) deferred; 13+ player TV scenes can grow past 720 px
  (as in B); open items 10 (rosette card back) and 11 («بعد از تو» needs a view change).

---

# Round 3 (after fix round 3)

Written by the coordinator from the verifier agent's report (read-only; judged on the gate log, the diff from `910b3d7`, file
times, the code, `build-notes.md`, `ui-review.md`, and the shots and `layout-a.json` made by the gate; nothing re-run).

**Verifier:** PASS (round 3)

- Round 3 touched four files: `scripts/checks/S15.sh`, `tests/shots/run.ts`, `src/client/themes/a/tokens.css`, `src/client/themes/a/a.css`;
  the gate log is newer than all of them and regenerated `layout-a.json`.
- Check 12 is real: it fails if a roster is pushed below 720, missing or zero height (14 listed shots), if the day stage ends below
  the roster's top, or if a shot is not 1280×720 (at least 19 entries). `run.ts` only adds (measurement and `layout-a.json`);
  nothing else in the shots run changed; a failed measurement fails the run. Gaps, not failures: the stage is measured only in
  day scenes; only fixture sizes (up to 12 players); a fixed 100dvh page would overlap the roster rather than scroll if there were
  too much content.
- `tokens.css` is under `src/client/themes/a/`; the three new rules are scoped to `[data-theme='a']`, change only word-spacing and
  logical text-align; no B, shared, God (except round 1's `themes.ts`), engine, views, protocol, server, content, assets or
  fixture file changed. Deviation: check 8 skips `tokens.css`, so these shared-class rules (under `[data-theme='a']`, not
  `[data-layout='a']`, because God's page has no data-layout) are not covered by it; the skip likely existed before round 3.
- No test or check weakened (no `tests/e2e/` file, `package.json` or global check changed; checks 1 to 11 as in round 2; check 12
  purely added). `fa.json` unchanged; the only Arabic-script text added is a CSS comment in `tokens.css` line 42 (never shown).
- No TSX changed in round 3; the new CSS only lays out and styles; no leak or rule risk.
- Still open: the god-lobby `[UX13] … @S9` title; the S10/S12 `card` state checks; reported items 4 and 6; H(S14) deferred;
  items 10 and 11.
