# Mafia Nights: master plan

**Status:** Approved 2026-12-17

## Context
The spec (`Mafia Nights companion app implementation spec.md`) describes a LAN-hosted Persian web app for
Mafia nights: moderator (God) console, player phones, shared screen. It must be correct (rules and secrecy)
and feel like a game, not an admin tool. Claude agents design and build it; the user is product manager and
the only human. Model budget is spent where mistakes are expensive.

- First real game night: mid-January 2027 or later; no fixed date yet. Proposal: a full trial game about
  2027-01-15, the real night a week or more after. `/derive-plan` sets the cut order (history, recap, extra
  animation first) and the user confirms the date.
- Devices: mixed iPhone and Android phones; laptop (mirrored or on a TV) as public screen.
- Machine: M1, 8 GB, about 20 GB free (2026-12-17). Node 24.24.0 installed that day. Playwright Chromium and
  WebKit are approved and installed by the first UI step (about 1 GB, estimate).

## Sequence
| # | Stage | Entry gate (on disk) | Ends with |
|---|---|---|---|
| 1 | Workflow setup (done) | — | this document |
| 2 | `/design-session` | this document approved | `ux-spec.md`, `rules.md` approved |
| 3 | `/arch-session` | design and rules approved | `architecture.md` approved |
| 4 | `/derive-plan` | architecture approved | `implementation-plan.md` approved |
| 5 | `/build-step`, then `/tweak` | plan approved | verified, tried and committed steps |

## Model routing
| Work | Agent or session | Model, effort |
|---|---|---|
| Design, architecture, derive-plan | user's session | Opus, high |
| Step planner | `planner` | Opus, high |
| Engine, filtering, protocol, sync, recovery, bulk Persian content | `implementer-core` | Opus, medium |
| Screens, wiring, well-specified work | `implementer` | Sonnet, medium |
| Independent verifier (no edit tools) | `verifier` | Opus, high |
| Screenshot review | `ui-reviewer` | Opus, medium |
| File search, log triage | `scout` | Haiku, low |
| Build orchestration, tweaks | user's session | Sonnet, medium |

No Fable reviews (user decision). The verifier carries a rules-and-leak checklist instead.
Price ratio per output token (2026-12 list prices): Opus 40, Sonnet 20, Haiku 1.

## Gates that run without the user
`scripts/verify.sh` runs the checks named in `scripts/checks/armed`; Stop hooks hold the agent while the step
in `plans/ACTIVE` fails. Checks: type check, lint and tests; every `R#` has a passed test; no user-facing text
outside the Persian files and no English on screen; nothing loaded from the internet; protocol-level role-leak
tests; screenshots of each view at phone and TV size; gate integrity. Only integrity is armed at setup; steps
arm the rest. Hooks and deny rules are guard rails, not a security boundary.

## Preliminary milestones (from spec section 11; `/derive-plan` decides)
1. Network spike on the real Wi-Fi.
2. Rules engine (moved ahead of screens: risk order).
3. Lobby, seating, setup, dealing.
4. Day loop.
5. Night loop.
6. Role content.
7. Polish and fun.

## Open questions for the design session
Also everything in spec section 10.
1. Last-move cards are drawn after the day's elimination, yet Green Path, Red Carpet and Dizziness act "that
   day". When do they take effect?
2. Seller comes after Dr. Lecter and Joker in the night order (section 3), and resolution (section 5) applies
   the Joker mark before the Seller purchase. Which abilities does a purchase cancel tonight?
3. Does the Die-hard's shield break on a night the Doctor saved them?
4. Do Professional and mafia shots happen simultaneously when the shooter is also shot?
5. The win rule says mafia count "equals" citizen count. Confirm "equals or exceeds", and when the
   Sleepwalker's next-day elimination counts.
6. The sample role record marks Doctor `optional: false`, but every special role is optional.
7. Does a Sleepwalker sacrifice also void a Final Shot?
8. In manual dealing, can a "roles do not match" message on a phone reveal which roles remain?
9. Is Dizziness a removed ability (section 5) or only an uncounted vote (section 2)?
10. Do the LAN address and player-typed names count as allowed non-Persian text?

## How we know the workflow works
- Setup: `scripts/selftest.sh` passes; a deliberately failing step is held by the Stop hook.
- Later: `/design-session` needs no explanation from the user; the first build step goes from plan to phone
  check without manual fixes to the workflow; a post-trial change goes through `/tweak` in one sitting.
