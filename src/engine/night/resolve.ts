// R4 to R13, R25, R28: one simultaneous resolution of the night's inputs, a reason on every line. Switches on
// action kinds and passives only. God's overrides replace a line's outcome; the effects follow the lines.
import type { NightEffects } from '../events.ts';
import type { PlayerId, RoleId } from '../ids.ts';
import { roleOf } from '../registration.ts';
import { ROLES } from '../roles.ts';
import type { Game, Line, Outcome, Reason } from '../types.ts';
import { activePassive, holderOf, playerById, sideIn, type Roles } from './abilities.ts';
import { detectiveAnswer, realTargets, redirectTo, validInputAt } from './advise.ts';
import { stepStatus } from './script.ts';

export type Resolution = { lines: Line[]; raw: Line[]; effects: NightEffects };

/** Line kinds in the order God reads them. */
const LINE_ORDER = ['death', 'shield', 'silence', 'purchase', 'inquiry', 'answer'] as const;
export type LineKind = (typeof LINE_ORDER)[number];

export const lineKind = (key: string): string => key.slice(0, key.indexOf(':'));

const emptyEffects = (): NightEffects => ({
  deaths: [],
  shieldBreaks: [],
  spentUses: [],
  silenced: [],
  purchase: null,
  dizziness: null,
  inquiry: null,
});

export function resolveNight(state: Game, roles: Roles = ROLES): Resolution {
  const night = state.night;
  if (!night || night.n === 0) return { lines: [], raw: [], effects: emptyEffects() };

  const deathCandidates = new Map<PlayerId, Line[]>();
  const others: Line[] = [];
  const spent = new Map<string, NightEffects['spentUses'][number]>();
  const make = (kind: LineKind, subject: PlayerId, outcome: Outcome, reason: Reason): Line => ({
    key: `${kind}:${subject}`,
    subject,
    outcome,
    reason,
  });
  const death = (subject: PlayerId, outcome: Outcome, reason: Reason) => {
    deathCandidates.set(subject, [...(deathCandidates.get(subject) ?? []), make('death', subject, outcome, reason)]);
  };
  const spend = (playerId: PlayerId, kind: string) => {
    const k = `${playerId}:${kind}`;
    const prev = spent.get(k);
    spent.set(k, { playerId, kind, count: (prev?.count ?? 0) + 1 });
  };
  const isMafia = (id: PlayerId) => sideIn(state, id, roles) === 'mafia';
  const saved = realTargets(state, 'save', roles);
  const lecter = realTargets(state, 'saveMafia', roles);

  night.steps.forEach((step, i) => {
    const input = validInputAt(state, i, roles);
    if (!input || step.kind === 'introMafia' || step.kind === 'introRole') return;
    const real = stepStatus(state, i, roles) === null;
    const t = input.target;

    // The mafia team shot (R5, R6); void on a sacrifice night (R13), recorded for the recap.
    if (step.kind === 'mafia') {
      if (!t) return;
      const target = playerById(state, t);
      if (!real) death(t, { key: 'lives' }, { key: 'mafiaVoid' });
      else if (saved.includes(t)) death(t, { key: 'lives' }, { key: 'doctorSaved' });
      else if (activePassive(state, target, 'mafiaShotShield', roles) && !target?.shieldBroken) {
        death(t, { key: 'lives' }, { key: 'dieHardShield' });
        others.push(make('shield', t, { key: 'shieldBreaks' }, { key: 'dieHardShield' }));
      } else death(t, { key: 'dies' }, { key: 'mafiaShot' });
      return;
    }

    if (!real) return;
    const holder = holderOf(state, step.roleId);
    const action = roles[step.roleId].action;
    if (!holder || !action) return;
    switch (action.kind) {
      case 'save':
      case 'saveMafia':
        if (t === holder.id) spend(holder.id, 'self');
        break;
      case 'mark':
        if (t) spend(holder.id, isMafia(t) ? 'markMafia' : 'markCitizen');
        break;
      case 'silence':
        if (t) {
          spend(holder.id, 'silence');
          others.push(make('silence', t, { key: 'silenced' }, { key: 'silence' }));
        }
        break;
      case 'buy':
        if (t) {
          spend(holder.id, 'buy');
          others.push(make('purchase', t, { key: 'bought' }, { key: 'purchase' }));
        }
        break;
      case 'inquiry':
        if (input.option === 'use') {
          spend(holder.id, 'inquiry');
          others.push(make('inquiry', holder.id, { key: 'inquiryGiven' }, { key: 'inquiry' }));
        }
        break;
      case 'sacrifice':
        if (input.option === 'use') {
          spend(holder.id, 'sacrifice');
          death(holder.id, { key: 'dies' }, { key: 'sacrifice' });
        }
        break;
      case 'ask':
        if (t) {
          // The answer as given, recorded with the Detective's input (plan decision 6); later changes to the
          // Joker's mark or the Sleepwalker's input do not rewrite it.
          const says = input.answer ?? detectiveAnswer(state, t, roles);
          others.push(make('answer', t, says === 'mafia' ? { key: 'saysMafia' } : { key: 'saysCitizen' }, { key: 'detectiveAnswer' }));
        }
        break;
      case 'shoot': {
        if (!t) break;
        // R8: a citizen-side target is unharmed and the shooter dies.
        if (!isMafia(t)) {
          death(holder.id, { key: 'dies' }, { key: 'professionalHitCitizen' });
          break;
        }
        const target = playerById(state, t);
        const guard = redirectTo(state, target, roles);
        if (guard) {
          // R10: the redirected shot kills the Bodyguard, shield or not, unless Dr. Lecter saved him.
          if (lecter.includes(guard.id)) death(guard.id, { key: 'lives' }, { key: 'lecterSaved' });
          else death(guard.id, { key: 'dies' }, { key: 'bodyguardTookShot' });
        } else if (lecter.includes(t)) {
          death(t, { key: 'lives' }, { key: 'lecterSaved' });
        } else if (activePassive(state, target, 'professionalShield', roles) && !target?.shieldBroken) {
          death(t, { key: 'lives' }, { key: 'bodyguardShield' });
          others.push(make('shield', t, { key: 'shieldBreaks' }, { key: 'bodyguardShield' }));
        } else {
          death(t, { key: 'dies' }, { key: 'professionalHitMafia' });
        }
        break;
      }
    }
  });

  // One death line per player: a killing line wins over a surviving one.
  const deathLines = [...deathCandidates.values()].map((ls) => ls.find((l) => l.outcome.key === 'dies') ?? ls[0]);
  const seat = (id: PlayerId) => playerById(state, id)?.seat ?? Infinity;
  const raw = [...deathLines, ...others].sort(
    (a, b) =>
      LINE_ORDER.indexOf(lineKind(a.key) as LineKind) - LINE_ORDER.indexOf(lineKind(b.key) as LineKind) ||
      seat(a.subject) - seat(b.subject),
  );
  const lines = raw.map((l) => (night.overrides[l.key] ? { ...l, outcome: structuredClone(night.overrides[l.key]) } : l));
  return { lines, raw, effects: effectsOf(state, lines, [...spent.values()], roles) };
}

function effectsOf(state: Game, lines: Line[], spentUses: NightEffects['spentUses'], roles: Roles): NightEffects {
  const pick = (kind: LineKind, outcome: string) =>
    lines.filter((l) => lineKind(l.key) === kind && l.outcome.key === outcome).map((l) => l.subject);
  const deaths = pick('death', 'dies');
  const inquiry = pick('inquiry', 'inquiryGiven').length > 0;
  let list: RoleId[] | null = null;
  if (inquiry) {
    // R28: the dealt role of every eliminated player, tonight's deaths included, in the fixed role order.
    const dead = state.players.filter((p) => !p.alive || deaths.includes(p.id));
    list = dead
      .map((p) => roleOf(state, p.id))
      .filter((r): r is RoleId => !!r)
      .sort((a, b) => roles[a].fixedOrder - roles[b].fixedOrder);
  }
  return {
    deaths,
    shieldBreaks: pick('shield', 'shieldBreaks'),
    spentUses,
    silenced: pick('silence', 'silenced'),
    purchase: pick('purchase', 'bought')[0] ?? null,
    dizziness: null,
    inquiry: list,
  };
}
