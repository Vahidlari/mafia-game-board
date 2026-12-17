---
name: build-step
description: Build one or more steps of the implementation plan in a plan, approve, implement, verify, fix loop.
disable-model-invocation: true
argument-hint: "S1 [S2 ...]"
---
Steps to build: $ARGUMENTS. If empty, ask which and do nothing else. You are the orchestrator: you
coordinate, run checks and talk to the user. Agents do the planning, code and review.

1. `scripts/check-gate.sh build` must pass. Unknown id: stop and list legal ids. Group ids into waves by the
   step matrix.
2. Check each step's dependencies on disk (disk wins over progress lines). If an earlier milestone's human
   check is neither done nor waived in its `verification.md`, ask the user about it first.
3. For each step, sequentially (parallel only if the user approves it for this wave: disjoint owned paths,
   `isolation: "worktree"`, at most 2, merged into `main` before verifying):
   a. Spawn `planner`. It writes `plans/<id>/plan.md`.
   b. Show its summary and new Persian strings, then STOP for the user's approval.
   c. Commit the approved plan. Write `plans/ACTIVE`: line 1 the step id, line 2 that commit's hash, then one
      owned path per line (folders end in `/`). The Stop hooks now enforce the checks.
   d. Spawn `implementer` (tier `standard`) or `implementer-core` (tier `core`). For engine work, require the
      report to show the `R#` tests failing before the code.
   e. Run `scripts/verify.sh <id>` yourself. Then spawn `verifier`; for UI steps also `ui-reviewer`. Check that
      `git status` is unchanged by the reviewers.
   f. On failure send the findings to the implementer (two rounds). Third round: spawn it with a stronger
      model or effort (`implementer` with `model: opus`; `implementer-core` with `effort: high`). Still failing:
      report `BLOCKED:` with what the user must do.
   g. Ask the user to do the step's human check on real devices, and to read the new Persian strings.
      Fix what they report (back to f) or, for small points, note them for `/tweak`.
   h. Write `plans/<id>/verification.md`: real command output, verifier verdict (required), human check (done,
      waived by the user, or pending), deviations. Update the two progress lines.
   i. Commit on `main`, delete `plans/ACTIVE`. Never push.

Stop, do not work around: a traced fact is false, a locked decision conflicts with reality, a device or input
is missing, or a change is needed outside the owned paths. To stop with failing checks, start a line with
`BLOCKED:`.
