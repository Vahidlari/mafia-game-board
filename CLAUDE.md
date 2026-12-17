# Mafia Nights

LAN-hosted Persian (RTL) web app that runs Iranian-style Mafia nights: God console, player phones, shared
screen. Two goals: **correct** (rules and behaviour exactly as specified) and **beautiful, like a game**.
Spec: `Mafia Nights companion app implementation spec.md`. Master plan: `docs/plan/master-plan.md`.
The user is product manager and the only human.

## Stages
Each ends in a document the user approves; the next refuses to start without it. Documents are the only
memory between sessions: write for a reader who saw no conversation.

| Command (only the user starts these) | Set first | Produces |
|---|---|---|
| `/design-session` | `/model opus`, `/effort high` | `docs/design/ux-spec.md` (UX#), `rules.md` (R#) |
| `/arch-session` | `/model opus`, `/effort high` | `docs/architecture/architecture.md` (A#) |
| `/derive-plan` | `/model opus`, `/effort high` | `docs/plan/implementation-plan.md` |
| `/build-step <ids>` | `/model sonnet`, `/effort medium` | code, `plans/<id>/` |
| `/build-range <S3 \| S3 S5 \| S3..S8>` | `/model sonnet`, `/effort medium` | same as `/build-step`, every phase in spawned agents |
| `/tweak <change>` | `/model sonnet`, `/effort medium` | small fix, `docs/tweaks.md` |

Where `rules.md` differs from the spec, `rules.md` wins.

## Rules
- Commit directly on `main`. Never push unless asked (`git push` is denied to agents; the user runs it).
- Never invent a test result or measurement. Missing input or unreachable device: a line starting `BLOCKED:`
  with what the user must do.
- Never weaken a test or check to make it pass.
- No player or public client ever receives a role it may not see.
- All user-facing text is Persian, in `fa.json` or content files; written or reviewed by a strong model, then
  by the user. Nothing is loaded from the internet.
- Role art and cards are original. No TV show logos, footage or cast photos.
- No agent teams or workflows that skip the user's approval between steps.
- This Mac: M1, 8 GB. Node 24 at `/opt/homebrew/opt/node@24/bin`. Run heavy work one at a time.

Checks: `scripts/verify.sh <id>`; self-test of the checks: `scripts/selftest.sh`.
