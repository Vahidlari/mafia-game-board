// The recap's lines (S17), theme-neutral: each item of a round becomes one or two lines, a string key with its params.
// Player names stay names (drawn in `<Name>` by `RecapLine`); lists are joined with `recap.sep`. The actor's role is
// read from the roster, where every role is public after the end. Void items add the "no effect" notes (S23).
import type { RecapItemView, RecapRoundView, RecapView, RosterEntry } from '../../../views/types.ts';
import { cardName } from '../../shared/content.ts';
import { t } from '../../shared/i18n.ts';
import type { RoleId } from '../../shared/roles.ts';

export type RowParam = { name: string } | { names: string[] } | { text: string } | { number: number };
export type Row = {
  key: string;
  params: Record<string, RowParam>;
  /** `data-recap-item`: the item's kind, `note` for a round with nothing in it, `winner` for the last line. */
  kind: string;
  act?: string;
  role?: RoleId;
  /** An act or a Mayor call that had no effect: God's always, every screen's once God revealed the full recap (S23). */
  suffix?: 'recap.void' | 'recap.noEffect';
};
export type Audience = 'god' | 'room';
export type RoundRows = { id: string; head: { key: string; params?: Record<string, number> }; rows: Row[] };

const SAVED: Record<Extract<RecapItemView, { kind: 'saved' }>['how'], string> = {
  save: 'recap.saved.doctor',
  lecter: 'recap.saved.lecter',
  shield: 'recap.saved.shield',
  sacrifice: 'recap.saved.sleepwalker',
  god: 'recap.saved.god',
};
const OUT: Record<Extract<RecapItemView, { kind: 'out' }>['cause'], string> = {
  vote: 'recap.out.vote',
  power: 'recap.out.mayor',
  lottery: 'recap.out.lottery',
  card: 'recap.out.other',
  other: 'recap.out.other',
};

/** A round's lines. Since S23 the audience no longer changes them (the recap it gets decides); it stays in the type for
 * the call sites. */
export const recapRows: (round: RecapRoundView, roster: readonly RosterEntry[], audience: Audience) => Row[] = (round, roster) => {
  const byId = new Map(roster.map((p) => [p.id, p]));
  const name = (id: string | undefined): RowParam => ({ name: (id && byId.get(id)?.name) || '' });
  const names = (ids: string[]): RowParam => ({ names: ids.map((id) => byId.get(id)?.name ?? '') });
  const roleOf = (id: string | undefined): RoleId | undefined => (id ? byId.get(id)?.publicRole : undefined);
  const rows: Row[] = [];
  const push = (row: Row) => {
    const out: Row = { key: row.key, params: row.params, kind: row.kind };
    if (row.act) out.act = row.act;
    if (row.role) out.role = row.role;
    // The note follows the item's `void` mark, which only God's recap or a revealed one carries (S23).
    if (row.suffix) out.suffix = row.suffix;
    rows.push(out);
  };
  for (const item of round.items) {
    switch (item.kind) {
      case 'act': {
        const self = item.by !== undefined && item.by === item.target;
        const key =
          item.act === 'save' && self ? 'recap.act.saveSelf' : item.act === 'mark' && self ? 'recap.act.markSelf' : `recap.act.${item.act}`;
        const params: Record<string, RowParam> = {};
        if (item.by) params.by = name(item.by);
        if (item.target && !self) params.target = name(item.target);
        if (item.answer) params.answer = { text: t(`side.${item.answer}`) };
        push({ key, params, kind: 'act', act: item.act, role: roleOf(item.by), suffix: item.void ? 'recap.void' : undefined });
        break;
      }
      case 'died':
        push({ key: 'recap.died', params: { who: name(item.who) }, kind: 'died', role: roleOf(item.who) });
        break;
      case 'saved':
        push({ key: SAVED[item.how], params: { who: name(item.who) }, kind: 'saved' });
        break;
      case 'challenge':
        push({ key: 'recap.challenge', params: { who: name(item.who) }, kind: 'challenge' });
        break;
      case 'defense':
        push(item.who.length ? { key: 'recap.defense', params: { names: names(item.who) }, kind: 'defense' } : { key: 'recap.noDefense', params: {}, kind: 'defense' });
        break;
      case 'stays':
        push({ key: 'recap.stays', params: { who: name(item.who) }, kind: 'stays' });
        break;
      case 'tie':
        push({ key: 'recap.tie', params: { names: names(item.who) }, kind: 'tie' });
        break;
      case 'noElimination':
        push({ key: 'recap.noElimination', params: {}, kind: 'noElimination' });
        break;
      case 'out':
        push({ key: OUT[item.cause], params: { who: name(item.who) }, kind: 'out', role: roleOf(item.who) });
        break;
      case 'mayorCall': {
        const params: Record<string, RowParam> = item.target ? { target: name(item.target) } : {};
        push({ key: `recap.mayor.${item.pick}`, params, kind: 'mayorCall', suffix: item.void ? 'recap.noEffect' : undefined });
        break;
      }
      case 'card':
        push({ key: 'recap.card.drew', params: { who: name(item.who), card: { text: cardName(item.card) } }, kind: 'card' });
        if (item.target && (item.card === 'greenPath' || item.card === 'redCarpet')) push({ key: `recap.card.${item.card}`, params: { target: name(item.target) }, kind: 'card' });
        if (item.target && item.right !== undefined) push({ key: item.right ? 'recap.card.right' : 'recap.card.wrong', params: { who: name(item.who), target: name(item.target) }, kind: 'card' });
        break;
    }
  }
  if (!rows.length) {
    const key = round.phase === 'night' && round.n === 0 ? 'recap.intro' : round.insomnia ? 'recap.insomnia' : 'recap.quiet';
    rows.push({ key, params: {}, kind: 'note' });
  }
  return rows;
};

/** The round's header: the introduction night, night n or day n (Persian digits through `t`). */
export function roundHead(round: RecapRoundView): RoundRows['head'] {
  if (round.phase === 'night' && round.n === 0) return { key: 'phase.introNight' };
  return { key: round.phase === 'night' ? 'phase.night' : 'phase.day', params: { n: round.n } };
}

/** Every round with its header and lines; the winners close the last round. */
export function recapRounds(recap: RecapView, roster: readonly RosterEntry[], audience: Audience): RoundRows[] {
  const out = recap.rounds.map((round) => ({ id: `${round.phase}-${round.n}`, head: roundHead(round), rows: recapRows(round, roster, audience) }));
  const last = out.at(-1);
  if (last && recap.winner) last.rows.push({ key: recap.winner === 'citizen' ? 'end.citizens' : 'end.mafia', params: {}, kind: 'winner' });
  return out;
}
