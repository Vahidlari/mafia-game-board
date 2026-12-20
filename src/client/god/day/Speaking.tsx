// The speaking round (R26): one tile per living player from the start seat, the timer, Next naming the following
// speaker, and the way on to the vote (or, on the introduction day, to the night).
import { useEffect, useState, type ReactNode } from 'react';
import { dayTiles, nextSpeaker, speakingOrder, type DayTile } from '../../../engine/index.ts';
import { t, Text } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import type { GameGod } from '../useGod.ts';
import { playerOf } from './bits.tsx';
import { Clock } from './Clock.tsx';
import { disabledText, Tile } from './Tile.tsx';

const HINT_MS = 6000;

export function Speaking({ god, toast, offsetMs }: { god: GameGod; toast: ReactNode; offsetMs: number }) {
  const { game } = god;
  const day = game.day as NonNullable<typeof game.day>;
  const tiles = dayTiles(game);
  const next = nextSpeaker(game);
  const order = speakingOrder(game);
  const after = next ? order.slice(order.indexOf(next) + 1).find((id) => !day.spoke.includes(id)) : undefined;
  const [hint, setHint] = useState<string | null>(null);
  useEffect(() => {
    if (!hint) return;
    const h = setTimeout(() => setHint(null), HINT_MS);
    return () => clearTimeout(h);
  }, [hint]);

  const challenge = (tile: DayTile) => {
    const { disabled, chips } = tile.challenge;
    if (disabled) {
      // A greyed icon sends nothing; it says why.
      setHint(disabledText(disabled.key));
      return;
    }
    if (chips.length) setHint(t('chip.challengeAfterSpoke'));
    god.send('startChallenge', { playerId: tile.playerId });
  };

  const toVote = () => god.send('openVote', { kind: 'accusation' });
  const nextName = next ? <Name>{playerOf(game, next).name}</Name> : null;
  return (
    <>
      <div className="god-scroll day" data-screen="day" data-stage="speaking">
        {day.intro && <p className="day-intro">{t('god.day.introHint')}</p>}
        {!next && <p className="day-done">{t('god.day.allSpoke')}</p>}
        <ul className="day-tiles">
          {tiles.map((tile) => (
            <Tile key={tile.playerId} game={game} tile={tile} speaking={day.speaker === tile.playerId} onChallenge={challenge} />
          ))}
        </ul>
      </div>
      <div className="god-actions">
        <Clock god={god} offsetMs={offsetMs} />
        {hint && (
          <p className="day-hint" data-hint-panel role="status">
            {hint}
          </p>
        )}
        {toast}
        {next && after && (
          <p className="hint" data-after>
            <Text k="god.day.after" params={{ name: <Name>{playerOf(game, after).name}</Name> }} />
          </p>
        )}
        {next ? (
          <>
            <button className="btn btn--primary" type="button" data-action="next-speaker" onClick={() => god.send('startSpeaker', { playerId: next })}>
              <span>
                <Text k={day.spoke.length ? 'god.day.next' : 'god.day.start'} params={{ name: nextName }} />
              </span>
            </button>
            {!day.intro && (
              <button className="btn btn--god" type="button" data-action="to-vote" onClick={toVote}>
                {t('god.day.toVote')}
              </button>
            )}
          </>
        ) : day.intro ? (
          <button className="btn btn--primary" type="button" data-action="night" onClick={() => god.send('callNight')}>
            {t('god.day.night')}
          </button>
        ) : (
          <button className="btn btn--primary" type="button" data-action="to-vote" onClick={toVote}>
            {t('god.day.toVote')}
          </button>
        )}
      </div>
    </>
  );
}
