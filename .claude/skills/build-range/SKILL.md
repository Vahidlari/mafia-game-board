---
name: build-range
description: Coordinate the build of one step, a list of steps, or a range (S3..S8). Every phase of every step runs in a spawned agent; this session only coordinates.
disable-model-invocation: true
argument-hint: "S3 | S3 S5 | S3..S8"
---
Steps: $ARGUMENTS. If empty, ask which and do nothing else. `S3` is one step, `S3 S5` a list, `S3..S8` every
step from S3 to S8 in matrix order. You are the coordinator. This is `/build-step` with the same gates,
approvals and per-step procedure (read `.claude/skills/build-step/SKILL.md` and follow it); what changes is who
does the work and how much of it you see. If the two ever disagree, `build-step` and `CLAUDE.md` win.

## Keep this session small
- You never read code, tests, diffs, a full `plan.md` (only its `## Summary` and Persian string table) or full
  logs, and you never implement, plan or review anything yourself. Planning, code, review and reading are agents'
  work: `planner`, `implementer` or `implementer-core` (by the step's tier), `verifier`, `ui-reviewer`, and
  `scout` for any lookup that would need more than a few lines of your own reading.
- End every spawn prompt with: "Final message at most 15 lines: verdict, what changed in one line each, any
  `BLOCKED:` line. Put detail in your files (`plans/<id>/`), not in the message." Tell it the step id, the
  plan path and `CLAUDE.md`; nothing else you have seen.
- Run `scripts/verify.sh <id>` yourself, one at a time: `scripts/verify.sh <id> > plans/.gate-verify-<id>.log 2>&1`,
  then show only the exit code and `tail -n 30` of the log. Pass the log path to agents, not its text. Run no other
  heavy job beside it (8 GB).
- Do not repeat what an agent said. After each wave print at most: step, verdict, commit, what the user must do,
  and the line `Resume with: /build-range <remaining>`. State lives on disk, so the user may `/clear` there.

## Start
1. `scripts/check-gate.sh build` must pass. Expand the argument; an unknown id, or a range that runs backwards, stops
   with the legal ids. Group the steps into waves by the step matrix of `docs/plan/implementation-plan.md`.
2. Read each step's state from disk (disk wins over progress lines) and start it at the furthest phase reached:
   `plans/<id>/verification.md` with `**Verifier:** PASS` committed: skip it and say so; a committed plan with
   `plans/ACTIVE` naming it: go to implement; a `plan.md` that exists but is not committed: show it for approval
   instead of planning again; nothing: plan.
3. Check each first step's dependencies against the Gate column (`V(Sn)` or `H(Sn)`). Missing: stop and say
   what is missing. A later step whose dependency is inside the range is checked when its wave comes.
4. Ask the user once, before anything is spawned, in one message: the waves and steps that will run, and, for
   each wave that has two steps, whether to run them in parallel (default no). Parallel is legal only if the
   owned paths in the matrix are disjoint and neither step edits `src/client/fa.json` (D7); otherwise say it is
   not offered. Never more than two at once.

## Each wave
5. **Plan.** Spawn one `planner` per step of the wave (together if parallel, one after another if not). Show
   each plan's `## Summary` and its new Persian strings (for a long table, its path and row count) and ask for
   **one** approval of the whole wave, with the decisions the planners list answered by their picks in bold. Say
   in that message that the yes also lets you commit each step's verified result on `main`. No yes, no
   implementation. Commit the approved plans (one commit).
6. **Implement.** Sequential steps: write `plans/ACTIVE` (step id, plan commit, owned paths; folders end in `/`)
   and spawn the implementer. For engine work require the report to show the `R#` tests failing first.
   Parallel pair: spawn both with `isolation: "worktree"`, no `plans/ACTIVE` yet, and tell them to run their own
   tests but not `scripts/verify.sh` (you run it, alone); a worktree may need its own `npm ci`, one at a time.
   Merge the pair one by one: commit the first worktree's work, merge it into `main`, then do steps 7 to 9 for
   it with its base commit being the commit just before that merge, and only then merge the second. A merge
   conflict is `BLOCKED:`.
7. **Verify.** Run `scripts/verify.sh <id>` as above, then spawn `verifier`, and for UI steps also
   `ui-reviewer`. Check that `git status` is unchanged by the reviewers.
8. **Fix.** On a failure give the findings (a path, not pasted text, where long) to the implementer: two
   rounds, continuing the same agent with `SendMessage` when you can, otherwise a fresh one. The third round
   uses the stronger setting from `build-step` step 3f. Still failing: stop with `BLOCKED:` and what the
   user must do.
9. **Close.** The `verification.md` and the two progress lines follow `build-step` step 3h, copied from real
   output only (the log and the agents' reports), never from memory. Human check by the Gate column: `H(Sn)`: stop, ask the user to do it on real devices and read the new strings, and go no
   further until they say done or waive it. `V(Sn)`: write `**Human check:** pending (batched into the
   <milestone> check)` and carry on. Commit on `main`, delete `plans/ACTIVE`. Never push.
10. Next wave, back to 5. Before each wave re-check its dependencies' gates; a wave never starts on a step that
    failed or is blocked, and a failed step never lets a dependent run.

## Stop, do not work around
A traced fact is false, a locked decision conflicts with reality, a device or input is missing, a change is
needed outside the owned paths, or an agent reports `BLOCKED:`. Finish nothing that depends on it, leave
`plans/ACTIVE` as it is, say what is done and what is not, and start a line with `BLOCKED:`.
When the range ends, give one table: step, verdict, commit, human check, open points for `/tweak`.
