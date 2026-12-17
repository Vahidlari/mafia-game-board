---
name: tweak
description: Light path for a small change after the user tried something. No planner, no agents.
disable-model-invocation: true
argument-hint: "what to change"
---
Change wanted: $ARGUMENTS. If empty, ask and do nothing else.

1. State the change in at most 5 lines: what, which files, how it will be checked.
2. **Hand over to `/build-step`** (stop, and say why) if it touches game rules, the protocol, sync, what any
   client receives, a path in `scripts/protected-paths`, or a gate script, or if it is more than a small change.
3. Commit nothing yet. Write `plans/ACTIVE`: `tweak`, then `git rev-parse HEAD`.
4. Implement in this session. For a bug, first add a regression test that fails, then fix it. New Persian
   strings need a strong model: if you are not Opus, propose them to the user and wait for their wording.
5. Run `scripts/verify.sh tweak` and `scripts/check-tweak.sh`. Both must pass.
6. Ask the user to try it.
7. After their yes: add one line to `docs/tweaks.md` (date, what, why), update the `UX#` entry if a design
   decision changed (tell the user, it is their approved document), commit on `main`, delete `plans/ACTIVE`.
   Never push.
