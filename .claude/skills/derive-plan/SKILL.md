---
name: derive-plan
description: Derive docs/plan/implementation-plan.md from the approved design, rules and architecture.
disable-model-invocation: true
model: opus
effort: high
---
**First:** if the session model is not Opus, ask the user to type `/model opus` and `/effort high`, and wait.
**Gate:** `scripts/check-gate.sh plan` passes, else say what is missing and stop.

Read `CLAUDE.md`, the spec, the master plan, `ux-spec.md`, `rules.md`, `architecture.md` and `scripts/`.
Write `docs/plan/implementation-plan.md` for agents that will not see this conversation:

- Line 1 `**Latest implemented step:** (none)`; line 2 `**Latest completed wave:** (none)`; then
  `**Status:** Draft`.
- `## Deadline and cut order`: confirm the game night date with the user (master plan proposes a trial game
  about 2027-01-15). Cut history, recap and extra animation first.
- `## Traced facts`: `### T1…`, each with evidence or marked `unverified`.
- `## Design decisions`: `### D1…`, each with the rejected alternative.
- `## Step matrix`: step, wave, depends on, owned paths, gate as an on-disk check. Parallel steps own disjoint
  paths.
- One `## Step S<n> — name` per step with these lines, each starting a line:
  `**Milestone:**`, `**Tier:**` (`core` or `standard`), `**Rules:**` (ids listed one by one, or `—`),
  `**UX:**`, `**Owned paths:**`, `**Arms:**` (check names, or `—`), `**Goal.**`, `**In scope.**`,
  `**Out of scope.**`, `**Mandatory reading.**`, `**Tasks.**`, `**Acceptance.**` (`- [ ]` items that fail if
  the behaviour is reverted), `**Verification.**`, `**Human check.**`
- `## Out of scope`, `## Global rules`.

## Ordering
By risk: phones on the real Wi-Fi first (with locked-phone reconnect, iPhone and Android), then the rules
engine, then screens. Each milestone ends in something the user can try on real phones. The first step sets
up the npm scripts and arms `toolchain`; `rules-coverage` is armed by the first engine step, `secrecy` by the
first step that sends roles, `screenshots` and the string checks by the first UI step (which also installs
Playwright Chromium and WebKit). `core` tier: engine, filtering, protocol, sync, recovery, bulk Persian content.

Also add the engine, filtering, protocol and sync paths to `scripts/protected-paths`.
Run `scripts/check-plan.sh`, fix until it passes, show its output, then ask for approval. Record
`**Status:** Approved <date>` only after an explicit yes. Commit.
