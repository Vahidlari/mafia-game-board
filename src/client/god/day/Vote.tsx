// The vote sheet (R21, R22, R24): a counter per player saved at once, the live threshold, the voter strip, open or
// closed, posting the counts to the laptop, the sum warning and the outcome, applied with one tap.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { livingFromStart, voteSheet, type DayOutcome } from '../../../engine/index.ts';
import { toFaDigits } from '../../shared/format.ts';
import { t, Text } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { Avatar } from '../../shared/ui/Avatar.tsx';
import type { PlayerId } from '../types.ts';
import type { GameGod } from '../useGod.ts';
import { Icon, Names, playerOf, Who } from './bits.tsx';

const SYNC_QUIET_MS = 900;

function Outcome({ game, outcome }: { game: GameGod['game']; outcome: DayOutcome }) {
  switch (outcome.kind) {
    case 'defense':
      return <Text k="god.vote.toDefense" params={{ names: <Names game={game} ids={outcome.players} /> }} />;
    case 'nobody':
      return <>{t('god.vote.nobody')}</>;
    case 'eliminated':
      return <Text k="god.vote.out" params={{ name: <Name>{playerOf(game, outcome.playerId).name}</Name> }} />;
    case 'stays':
      return <Text k="god.vote.stays" params={{ name: <Name>{playerOf(game, outcome.playerId).name}</Name> }} />;
    case 'tie':
      return <Text k="god.vote.tie" params={{ names: <Names game={game} ids={outcome.players} /> }} />;
    default:
      return null;
  }
}

export function Vote({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const { game } = god;
  const day = game.day as NonNullable<typeof game.day>;
  const sheet = voteSheet(game);
  const vote = day.vote;
  const [local, setLocal] = useState<Record<PlayerId, number>>(vote?.counts ?? {});
  const touched = useRef(0);
  // The view is the truth again once taps have been quiet for a moment (an undo, another device).
  const stored = JSON.stringify(vote?.counts ?? {});
  useEffect(() => {
    const wait = Math.max(0, touched.current + SYNC_QUIET_MS - Date.now());
    const h = setTimeout(() => setLocal(JSON.parse(stored) as Record<PlayerId, number>), wait);
    return () => clearTimeout(h);
  }, [stored, vote?.id]);
  if (!sheet || !vote) return null;

  const count = (id: PlayerId) => local[id] ?? 0;
  const set = (id: PlayerId, n: number) => {
    if (n < 0) return;
    touched.current = Date.now();
    setLocal((old) => ({ ...old, [id]: n }));
    god.send('setVoteCounts', { counts: { [id]: n } });
  };
  const entered = Object.values(vote.counts).some((n) => n > 0) || Object.values(local).some((n) => n > 0);
  const switchTo = (visibility: 'open' | 'closed') => god.send('openVote', { kind: vote.kind, visibility });
  const voters = livingFromStart(game);
  return (
    <>
      <div className="god-scroll day" data-screen="day" data-stage={vote.kind}>
        <p className="day-intro">{t('god.vote.count')}</p>
        <ul className="chips day-chips">
          {sheet.notes.map((c) => (
            <li key={c.key} className="night-chip" data-chip={c.key} data-tone={c.tone}>
              {t(`chip.${c.key}`, c.params as Record<string, string | number> | undefined)}
            </li>
          ))}
        </ul>
        {!entered && !vote.posted && !vote.applied && (
          <div className="segments day-vis" role="group">
            {(['open', 'closed'] as const).map((v) => (
              <button key={v} className="segment" type="button" data-vis={v} aria-pressed={vote.visibility === v} onClick={() => vote.visibility !== v && switchTo(v)}>
                {t(`god.vote.${v}`)}
              </button>
            ))}
          </div>
        )}
        <section className="voters" data-voters aria-label={t('god.vote.voters')}>
          <h3 className="setting__label">{t('god.vote.voters')}</h3>
          <ul>
            {voters.map((id) => {
              const dizzy = sheet.uncounted.includes(id);
              const out = sheet.notEligible.includes(id);
              const p = playerOf(game, id);
              return (
                <li key={id} data-voter={id} data-dizzy={dizzy ? '' : undefined} data-defense={out ? '' : undefined}>
                  {dizzy ? <i className="voter-dot" /> : <Avatar name={p.name} avatar={p.avatar} />}
                </li>
              );
            })}
          </ul>
        </section>
        <ul className="vote-rows">
          {sheet.rows.map((row) => (
            <li key={row.playerId} className="vote-row" data-vote-row={row.playerId}>
              <Who game={game} id={row.playerId} />
              <span className="vote-row__chips">
                {row.chips.map((c) => (
                  <span key={c.key} data-chip={c.key} data-tone={c.tone}>
                    {t(`chip.${c.key}`)}
                  </span>
                ))}
              </span>
              <span className="counter">
                <button className="round" type="button" data-dec={row.playerId} aria-label="-" disabled={count(row.playerId) <= 0 || vote.applied} onClick={() => set(row.playerId, count(row.playerId) - 1)}>
                  <Icon name="minus" />
                </button>
                <output className="counter__n" data-count={row.playerId}>
                  {toFaDigits(count(row.playerId))}
                </output>
                <button className="round" type="button" data-inc={row.playerId} aria-label="+" disabled={vote.applied} onClick={() => set(row.playerId, count(row.playerId) + 1)}>
                  <Icon name="plus" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="god-actions">
        <p className="day-outcome" data-outcome>
          <Outcome game={game} outcome={sheet.outcome} />
        </p>
        {toast}
        {vote.visibility === 'open' &&
          (vote.posted ? (
            <p className="hint" data-posted>
              {t('god.vote.posted')}
            </p>
          ) : (
            <button className="btn btn--god" type="button" data-action="post-tally" onClick={() => god.send('postTally')}>
              {t('god.vote.post')}
            </button>
          ))}
        <button className="btn btn--primary" type="button" data-action="apply-vote" onClick={() => god.send('applyVote')}>
          {t('god.vote.apply')}
        </button>
      </div>
    </>
  );
}
