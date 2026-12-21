// S17 recap(events): the game's timeline, night by night and day by day, read from the event log only (A1). Each night
// is read in the state just before its NightConfirmed: the acts God entered, in script order (no "no action" input, no
// fake wake; a dizzy holder's act is marked `void`, R19), then the death lines as God confirmed them. Days list the
// challenges, the votes' outcomes (never the counts), the Mayor's calls, the eliminations and the cards. Players are
// named by id; no item names a role (screens read the roles from the roster after the end). Switches on action kinds
// and card data, never on role ids.
import { CARD_DATA } from './cards/data.ts';
import { DAY_POWER_CAUSE, type GameEvent } from './events.ts';
import type { CardId, PlayerId, Side } from './ids.ts';
import { holderOf } from './night/abilities.ts';
import { validInputAt } from './night/advise.ts';
import { lineKind } from './night/resolve.ts';
import { stepStatus } from './night/script.ts';
import { ROLES, type ActionKind } from './roles.ts';
import { evolve } from './evolve.ts';
import type { Game, Line, ScriptStep } from './types.ts';

export type RecapAct = 'mafiaShot' | 'finalShot' | 'dizziness' | 'save' | 'mark' | 'ask' | 'shoot' | 'silence' | 'buy' | 'sacrifice' | 'inquiry';
/** How a player survived: the Doctor's save, Dr. Lecter's save, a shield, the Sleepwalker's sacrifice, or God's call.
 * The values are no role ids (a view must hold none outside the roster). */
export type SavedHow = 'save' | 'lecter' | 'shield' | 'sacrifice' | 'god';
/** Why a player left: `power` is the Mayor's elimination (the event's `mayor` cause, renamed: no role id in a view). */
export type OutCause = 'vote' | 'power' | 'lottery' | 'card' | 'other';

export type RecapItem =
  /** No `by` for the mafia team; `answer`: the Detective's answer as confirmed; `void`: the holder was dizzy (R19). */
  | { kind: 'act'; act: RecapAct; by?: PlayerId; target?: PlayerId; answer?: Side; void?: true }
  | { kind: 'died'; who: PlayerId }
  | { kind: 'saved'; who: PlayerId; how: SavedHow }
  | { kind: 'challenge'; who: PlayerId }
  /** The accusation vote's outcome; an empty list: nobody went to defense. */
  | { kind: 'defense'; who: PlayerId[] }
  | { kind: 'stays'; who: PlayerId }
  | { kind: 'tie'; who: PlayerId[] }
  /** The elimination vote put nobody out (every defendant had left the table). */
  | { kind: 'noElimination' }
  | { kind: 'out'; who: PlayerId; cause: OutCause }
  /** `void`: a cancel or an elimination that had no effect (R19, R27). */
  | { kind: 'mayorCall'; pick: 'pass' | 'cancel' | 'eliminate'; target?: PlayerId; void?: true }
  /** `target`: the drawer's choice; `right`: a published Beautiful Mind guess (the role named is left out). */
  | { kind: 'card'; who: PlayerId; card: CardId; target?: PlayerId; right?: boolean };

export type RecapRound = { phase: 'night' | 'day'; n: number; insomnia?: true; items: RecapItem[] };
export type Recap = { winner: Side | null; rounds: RecapRound[] };

const ACTS: Partial<Record<ActionKind, RecapAct>> = {
  save: 'save',
  saveMafia: 'save',
  ask: 'ask',
  shoot: 'shoot',
  inquiry: 'inquiry',
  silence: 'silence',
  buy: 'buy',
  sacrifice: 'sacrifice',
  mark: 'mark',
};

/** A surviving death line: how the player was kept alive, by its reason; any killing reason kept alive is God's call. */
const SAVED_BY: Record<string, SavedHow> = {
  doctorSaved: 'save',
  finalShotSaved: 'save',
  lecterSaved: 'lecter',
  dieHardShield: 'shield',
  finalShotShield: 'shield',
  bodyguardShield: 'shield',
  mafiaVoid: 'sacrifice',
  finalShotVoid: 'sacrifice',
};

/** The acts of the night in `state` (just before its confirmation), in script order. */
function nightActs(state: Game, lines: readonly Line[]): RecapItem[] {
  const out: RecapItem[] = [];
  const steps: ScriptStep[] = state.night?.steps ?? [];
  steps.forEach((step, i) => {
    if (step.kind === 'introMafia' || step.kind === 'introRole') return;
    const input = validInputAt(state, i);
    if (!input) return;
    const target = input.target ?? undefined;
    if (step.kind === 'card') {
      if (!target) return;
      const effect = CARD_DATA[step.card].effect;
      if (effect === 'dizzy') out.push({ kind: 'act', act: 'dizziness', by: step.playerId, target });
      if (effect === 'shot') out.push({ kind: 'act', act: 'finalShot', by: step.playerId, target });
      return;
    }
    if (step.kind === 'mafia') {
      if (target) out.push({ kind: 'act', act: 'mafiaShot', target });
      return;
    }
    // A fake wake (dead, no uses, ability sold) changes nothing and is left out; a dizzy step is kept, marked void.
    if (step.fake) return;
    const action = ROLES[step.roleId].action;
    const act = action ? ACTS[action.kind] : undefined;
    const holder = holderOf(state, step.roleId);
    if (!act || !holder) return;
    const uses = input.option === 'use';
    if (!target && !uses) return;
    const item: Extract<RecapItem, { kind: 'act' }> = { kind: 'act', act, by: holder.id };
    if (target) item.target = target;
    if (act === 'ask' && target) {
      const line = lines.find((l) => l.key === `answer:${target}`);
      item.answer = line ? (line.outcome.key === 'saysMafia' ? 'mafia' : 'citizen') : (input.answer ?? 'citizen');
    }
    if (stepStatus(state, i)?.key === 'dizzy') item.void = true;
    out.push(item);
  });
  return out;
}

/** Deaths and saves from the death lines as confirmed (God's overrides included). */
function nightDeaths(lines: readonly Line[]): RecapItem[] {
  const out: RecapItem[] = [];
  for (const line of lines) {
    if (lineKind(line.key) !== 'death') continue;
    if (line.outcome.key === 'dies') out.push({ kind: 'died', who: line.subject });
    else out.push({ kind: 'saved', who: line.subject, how: SAVED_BY[line.reason.key] ?? 'god' });
  }
  return out;
}

export function recap(events: readonly GameEvent[]): Recap {
  const rounds: RecapRound[] = [];
  let winner: Side | null = null;
  let state: Game | null = null;
  const current = (): RecapItem[] => {
    const last = rounds.at(-1);
    if (last) return last.items;
    const first: RecapRound = { phase: 'day', n: 0, items: [] };
    rounds.push(first);
    return first.items;
  };
  /** The current day's draw item, to complete with the choice and the guess. */
  let draw: Extract<RecapItem, { kind: 'card' }> | null = null;

  for (const event of events) {
    const before: Game | null = state;
    switch (event.type) {
      case 'NightConfirmed':
        if (before) current().push(...nightActs(before, event.payload.lines), ...nightDeaths(event.payload.lines));
        break;
      case 'ChallengeStarted':
        current().push({ kind: 'challenge', who: event.payload.playerId });
        break;
      case 'VoteApplied': {
        const kind = before?.day?.vote?.kind;
        const o = event.payload.outcome;
        if (kind === 'accusation') {
          if (o.kind === 'defense') current().push({ kind: 'defense', who: [...o.players] });
          if (o.kind === 'nobody') current().push({ kind: 'defense', who: [] });
        } else if (kind === 'elimination') {
          if (o.kind === 'stays') current().push({ kind: 'stays', who: o.playerId });
          if (o.kind === 'tie') current().push({ kind: 'tie', who: [...o.players] });
          if (o.kind === 'nobody') current().push({ kind: 'noElimination' });
        }
        break;
      }
      case 'MayorCalled': {
        const { choice, effective } = event.payload;
        const pick = typeof choice === 'object' ? 'eliminate' : choice;
        const item: Extract<RecapItem, { kind: 'mayorCall' }> = { kind: 'mayorCall', pick };
        if (typeof choice === 'object') item.target = choice.eliminate;
        if (!effective && pick !== 'pass') item.void = true;
        current().push(item);
        break;
      }
      case 'Eliminated':
        current().push({ kind: 'out', who: event.payload.playerId, cause: event.payload.cause === DAY_POWER_CAUSE ? 'power' : event.payload.cause });
        break;
      case 'CardDrawn':
        draw = { kind: 'card', who: event.payload.playerId, card: event.payload.card };
        current().push(draw);
        break;
      case 'CardChoiceSet':
        if (draw) draw.target = event.payload.choice.target;
        break;
      case 'CardPublished':
        if (draw && CARD_DATA[draw.card].choice === 'guess') draw.right = !!event.payload.returns;
        break;
      case 'GameEnded':
        winner = event.payload.winner;
        break;
      default:
        break;
    }
    state = evolve(state, event);
    if (event.type === 'NightStarted') {
      const round: RecapRound = { phase: 'night', n: event.payload.n, items: [] };
      if (event.payload.insomnia) round.insomnia = true;
      rounds.push(round);
      draw = null;
    }
    if (event.type === 'DayStarted') {
      rounds.push({ phase: 'day', n: state.day?.n ?? 1, items: [] });
      draw = null;
    }
  }
  return { winner, rounds };
}
