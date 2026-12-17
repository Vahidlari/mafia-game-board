# Task: plan the agent workflow and mega-plan for Mafia Nights

You are setting up how this project will be designed and built, mostly by Claude agents, with me as
product manager and the only human. You are in plan mode: investigate, ask me what you cannot resolve,
and present a plan. Change nothing until I approve it.

## What we are building
`Mafia Nights companion app implementation spec.md` describes a LAN-hosted Persian (RTL) web app that
runs Iranian-style Mafia nights: a moderator console, player phones and a shared screen. Read all of it.

I want two things from the result: it is correct (the game rules and app behaviour are exactly as
specified) and it looks and feels beautiful, like a game and not like an admin tool. I also want to spend
model budget wisely: strong models where mistakes are expensive, cheaper ones for well-specified work.

## Read first
- The spec.
- `~/MyProjects/karaoke-builder`: `CLAUDE.md`, `.claude/` (skills, agents, settings), `scripts/`,
  `docs/`, and `plans/`. That project used the workflow I want to reuse. Treat it as a proven starting
  point, not a template to copy: adapt it to this stack, and tell me what you changed and why. Note that
  its steps S7 to S9 were added after I tried the app; this workflow needs a planned, cheap path for that.

## This machine
M1 Mac, 8 GB RAM, about 20 GB free disk. When last checked, `node` and `npm` were not installed and
`python3` was 3.9.6. Re-check, and include any installation in the plan for my approval.

## Sequence of the whole project
1. This session: plan, then create the workflow files.
2. `/design-session`: me and a product designer.
3. `/arch-session`: me and a software architect.
4. `/derive-plan`: implementation steps derived from the approved design and architecture.
5. `/build-step`: build, verify, I test.

Each stage ends with a document I approve, and the next stage refuses to start without it. The documents
on disk are the only memory between sessions, so write each for a reader who saw no earlier conversation.

Do not fix the implementation steps in this session. They depend on decisions not yet made. The master
plan may list the spec's section 11 milestones as preliminary.

## What the approved plan must produce
`CLAUDE.md`, `.gitignore`, `docs/plan/master-plan.md`, `.claude/skills/`, `.claude/agents/`,
`.claude/settings.json` and `scripts/`. Then stop. No product code, and do not start the design session.

### Skills (all started only by me)

**`design-session`**: you act as a world-class product designer who has moderated and played hundreds of
Iranian Mafia games (Shabhaye Mafia and home games) and knows how a table behaves: what the moderator
(God) can manage one-handed, what leaks information, where games stall. I am the product manager.
- One topic per turn, at most three questions, each with a recommendation and, where useful, a text
  wireframe. Push back when a wish hurts play or secrecy.
- The spec is the baseline. Spend the conversation on what it leaves open, contradicts, or has not been
  played through. Walk through full nights and days as scenarios to find these.
- Label claims about the TV show's rules that come from memory or disagreeing sources. I decide.
- Cover section 10 and at least these, which look unresolved in the spec:
  - Last-move cards are drawn after the day's elimination, yet Green Path, Red Carpet and Dizziness act
    "that day". When do they take effect?
  - Seller comes after Dr. Lecter and Joker in the night order (section 3), and resolution (section 5)
    applies the Joker mark before the Seller purchase. Which abilities does a purchase cancel tonight?
  - Does the Die-hard's shield break on a night the Doctor saved them?
  - Do Professional and mafia shots happen simultaneously when the shooter is also shot?
  - The win rule says mafia count "equals" citizen count. Confirm "equals or exceeds", and when the
    Sleepwalker's next-day elimination counts.
  - The sample role record marks Doctor `optional: false`, but every special role is optional.
- Visual direction: build two or three distinct directions as self-contained HTML mockups in
  `docs/design/mockups/` for the player phone, God console and public screen, so I choose by looking.
  Then fix design tokens, typography, motion, sound character and the artwork brief (role art and cards
  must be original; no TV show logos, footage or cast photos).
- Outputs: `docs/design/ux-spec.md` (flows, screens, decisions `UX#` with the rejected alternative) and
  `docs/design/rules.md`: every rule and default as a numbered `R#` with at least one concrete
  given/when/then example. These examples become engine tests. Where `rules.md` differs from the spec,
  it records the change and wins.

**`arch-session`**: you act as a senior software architect. Gate: design and rules approved.
- One topic per turn, at least two options compared, one recommended. Start from the spec's section 7.
- Topics: rules engine as pure functions over an event log; role and card data model; per-audience state
  filtering (a role leak is the worst bug this app can have); WebSocket protocol, reconnect and idempotent
  commands; server timers; persistence and undo; client framework, RTL, animation and offline assets;
  module boundaries that let steps be built in parallel; test strategy at engine, protocol and browser level.
- Output: `docs/architecture/architecture.md` with decisions `A#`.

**`derive-plan`**: writes `docs/plan/implementation-plan.md` in the karaoke-builder shape. In addition:
- Order by risk: phones on the real Wi-Fi first, then the rules engine, then screens.
- Each step names its complexity tier, which selects the implementer model.
- Each step lists the `R#` and `UX#` it implements. `scripts/check-plan.sh` fails if any is unassigned.
- Each milestone ends in something I can try on real phones.

**`build-step`**: plan, my approval, implement, verify, fix, my check, commit. Take karaoke-builder's
loop. Tests for engine work are written from the `R#` examples before the code. After two failed fix
rounds, escalate the implementer to the stronger model before reporting `BLOCKED:`.

**`tweak`**: the light path for small changes after I try something: no separate planner, a short
statement of the change, implement, run checks, and add a regression test for bugs. It hands over to
`build-step` if the change touches rules, the protocol or secrecy.

### Agents and model routing
Set `model` and `effort` in each agent definition. Proposed starting point; verify what the installed
Claude Code supports, and argue for changes:

| Work | Model, effort |
|---|---|
| Design and architecture sessions, derive-plan | Opus, high |
| Step planner | Opus, high |
| Implementer: rules engine, state filtering, sync and recovery | Opus, medium |
| Implementer: screens, content wiring, well-specified work | Sonnet, medium |
| Independent verifier (fresh context, no edit tools) | Opus, high |
| UI reviewer (judges screenshots against mockups and tokens) | Opus, medium |
| File search, log triage | Haiku |
| One-off review of the architecture and the engine, only if I approve the cost | Fable |

The session model drives the orchestrator, so say in `CLAUDE.md` which `/model` and `/effort` to use for
each skill, or set them in skill frontmatter. Persian text shown to users is written or reviewed by a
strong model and then by me. Do not use agent teams or workflows that skip my approval between steps.

### Gates that run without me
Deterministic checks are cheaper and more reliable than model review, so script what can be scripted, and
have the Stop hook hold an agent until the active step passes:
- type check, lint, tests;
- every `R#` has a test that references it;
- no user-facing string outside the Persian string file, and no English in it;
- no asset loaded from the internet;
- a protocol-level test showing that no player or public client ever receives a role it may not see;
- for UI steps, browser screenshots of each view at phone and TV sizes, saved for the UI reviewer and me.

Show that the gate works by making one check fail on purpose.

## Working rules to carry into `CLAUDE.md`
- Commit directly on `main`; never push unless I ask (as in karaoke-builder).
- Never invent a test result or measurement. Missing input or unreachable device: `BLOCKED:` with what I
  need to do.
- Never weaken a test or check to make it pass.
- Keep `CLAUDE.md` short; detail belongs in the skill or document that needs it.

## Your plan
Present: what you learned from karaoke-builder and what you change; the file list with each file's job;
the model routing with a rough relative cost view; the gates; the preliminary milestones; what you need
from me; and how we will know the workflow works. Before presenting it, ask me about anything that changes
the plan, including the date of the first real game night.
