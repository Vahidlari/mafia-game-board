# S20 verifier

Written by the coordinator from the verifier agent's report (the verifier is read-only and could not write the file).

**Verifier:** PASS

- Gate: the verifier's own `scripts/verify.sh S20` run had one FAIL, integrity on the untracked draft `plans/S14/plan.md`
  (outside S20, expected). All other checks ok: toolchain 349, screenshots 82, strings static/rendered, offline,
  rules-coverage 34/34, secrecy, S20 checks 1-6.
- Decisions 1-3 (todaysDraw, `published.card`, card by day only): `public.ts` sets `view.card` only when
  `phase==='day' && todaysDraw(game)?.published && published.card`, assigned directly with no spread.
- Decision 4 (End game by day keeps the card): test 5 passes.
- Decision 5 and check 3: existing `tests/views` files are byte-identical; the diff from `6797e68` is `public.ts`
  (+5/-2) and a comment in `types.ts`.
- Tests 1-6 exist with the plan's titles. Re-run against the base `public.ts` in a scratch copy: tests 2, 3, 4, 6 fail,
  1 and 5 pass, matching `tests-red.txt`. Three wrong versions of the rule are caught (no phase check: 2 fail; no
  todaysDraw check: 4 fail; accepting an unpublished draw: 2 fail).
- Test 6 ([SECRECY:public]) covers every prefix of every fixture game plus `twoDays`; it asserts card presence equals
  (day and today's draw published), and that no unpublished draw's id appears in the public JSON. It requires
  withCard > 0 and withUnpublished > 0 so it cannot pass empty.
- Owned paths: only `src/views`, `tests/views`, `plans/S20`, `scripts/checks/S20.sh`. No gate script, npm script or
  test weakened. Persian strings: none.
- Leaks: none found. The night view returns before the card line; morning, a later day and a day with an
  unpublished draw carry no card; a second draw on one day is refused.
- Minor, not blocking: test 1 compares only the `card` field of two phones' views.
- Still open (as the plan says): the engine keeps `published.card` for the whole game and the God view still gets it;
  clearing it would be a later engine step.
