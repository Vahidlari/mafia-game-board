// The death lottery (R23): with app cards, shuffle and tap the number each tied player calls until the red one;
// with paper cards, tap the player who drew red.
import { useState, type ReactNode } from 'react';
import { toFaDigits } from '../../shared/format.ts';
import { t, Text } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { NarrationLine } from '../NarrationLine.tsx';
import type { PlayerId } from '../types.ts';
import type { GameGod } from '../useGod.ts';
import { playerOf, Who } from './bits.tsx';

/** The numbered cards: tapped by the caller's number while the lottery runs, flipped and read-only after it. */
export function LotteryCards({ god, caller }: { god: GameGod; caller?: PlayerId }) {
  const { game } = god;
  const lottery = game.day?.lottery;
  if (!lottery) return null;
  const cardOf = (n: number) => lottery.picks.find((p) => p.card === n);
  return (
    <div className="lottery-cards">
      {lottery.tied.map((_, i) => {
        const n = i + 1;
        const pick = cardOf(n);
        return (
          <button
            key={n}
            type="button"
            className="lottery-card"
            data-card={n}
            data-red={pick?.red ? '' : undefined}
            data-safe={pick && !pick.red ? '' : undefined}
            disabled={!!pick || !caller}
            onClick={() => caller && god.send('pickLottery', { playerId: caller, card: n })}
          >
            <span className="lottery-card__n">{toFaDigits(n)}</span>
            {pick && (
              <span className="lottery-card__face">
                {t(pick.red ? 'god.lottery.red' : 'god.lottery.safe')}
                <small>
                  <Name>{playerOf(game, pick.playerId).name}</Name>
                </small>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Lottery({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const { game } = god;
  const day = game.day as NonNullable<typeof game.day>;
  const lottery = day.lottery;
  const [paper, setPaper] = useState(false);
  const [chosen, setChosen] = useState<PlayerId | null>(null);
  if (!lottery) return null;
  const shuffled = lottery.redIndex !== undefined;
  const open = lottery.tied.filter((id) => !lottery.picks.some((p) => p.playerId === id) && playerOf(game, id).alive);
  // The caller is the first tied player without a pick; a tap on another player switches.
  const caller = chosen && open.includes(chosen) ? chosen : open[0];
  return (
    <>
      <div className="god-scroll day" data-screen="day" data-stage="lottery">
        <NarrationLine game={game} event="lotteryStart" />
        {(shuffled || paper) && (
          <ul className="day-tiles day-callers">
            {lottery.tied.map((id) => {
              const pick = lottery.picks.find((p) => p.playerId === id);
              return (
                <li key={id} className="day-tile" data-tied={id} data-red={pick?.red ? '' : undefined}>
                  {paper ? (
                    <button className="tile" type="button" data-paper={id} disabled={!!pick || !playerOf(game, id).alive} onClick={() => god.send('pickLottery', { playerId: id })}>
                      <Who game={game} id={id} />
                    </button>
                  ) : (
                    <button className="seat" type="button" data-caller-option={id} aria-pressed={caller === id} disabled={!!pick} onClick={() => setChosen(id)}>
                      <Who game={game} id={id} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {paper && <p className="day-intro">{t('god.lottery.paperHint')}</p>}
        {shuffled && !paper && caller && (
          <p className="day-call" data-caller={caller}>
            <Text k="god.lottery.call" params={{ name: <Name>{playerOf(game, caller).name}</Name> }} />
          </p>
        )}
        {shuffled && !paper && <LotteryCards god={god} caller={caller} />}
      </div>
      <div className="god-actions">
        {toast}
        {!shuffled && !paper && (
          <>
            <button className="btn btn--primary" type="button" data-action="shuffle" onClick={() => god.send('shuffleLottery')}>
              {t('god.lottery.shuffle')}
            </button>
            <button className="btn btn--god" type="button" data-action="paper" onClick={() => setPaper(true)}>
              {t('god.lottery.paper')}
            </button>
          </>
        )}
      </div>
    </>
  );
}
