# S5 verification

## scripts/verify.sh S5 (run 2026-12-18, after merging into main; base 4d611fd)
Exit 0. Real output (tail of the log):
```
ok: integrity (8 changed file(s) since 4d611fd2e3)
ok: toolchain (111 tests passed)
ok: screenshots (22 in plans/S5/shots)
ok: strings-static (72 files)
ok: strings-rendered (22 view renders)
ok: offline (72 source, 9 built files)
ok: rules-coverage (4 of 34 rules due)
ok: S5: every planned content test passed
ok: S5: content JSON equals the plan's Persian tables
ok: S5: content/terminal.json unchanged since 4d611fd2e3b739a75864959325eaa76519dfc81d
ok: S5 checks
PASS: S5
```

## Tests failing before the content
`vitest run tests/content` before any JSON existed: `Tests 16 failed (16)`, each with "content/roles.json does
not exist". After: `Tests 16 passed (16)` (implementer report; details in `implementation.md`).

## Verifier
**Verifier:** PASS (independent review of `git diff 4d611fd..HEAD`; `scripts/checks/S5.sh` rerun read-only: content
JSON equals the plan's Persian tables; 14 roles, 6 cards, 53 narration keys, 17 terms; no leak or rule risk;
changed no file). **UI review:** not applicable (no screen).

**Human check:** pending (batched into the M2 check). The user approved the Persian tables in `plan.md` before the
build (2026-12-18, "Go ahead"); the JSON was generated from those tables.

## Deviations and open points
- Built in a separate worktree in parallel with S4, so `S5.sh` check 3 could not run there (no `plans/ACTIVE`);
  it passed after the merge.
- The one-sentence test allows a mid-line ellipsis "…" (follows decision 8 as written).
- Contradictions reported in `plan.md` and left for the user: R7 vs R14 (Doctor and Final Shot); UX14 one sentence
  vs its three-sentence sample; `card_fa` missing from the architecture's `roles.json`; D8/T8 still say Persian
  terminal text.
