// The end of the day: what happened to the vote or the lottery, the last-move card, and the night call.
import { useState, type ReactNode } from 'react';
import { nextCard, todaysDraw } from '../../../engine/index.ts';
import { t } from '../../shared/i18n.ts';
import { NarrationLine } from '../NarrationLine.tsx';
import type { GameGod } from '../useGod.ts';
import { playerOf } from './bits.tsx';
import { LastMove } from './LastMove.tsx';
import { LotteryCards } from './Lottery.tsx';

export function Over({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const { game } = god;
  const day = game.day as NonNullable<typeof game.day>;
  const out = day.eliminated;
  const event = out ? `elim.${out.cause}` : game.published.outcome?.kind === 'mayorCancel' ? 'elim.mayorCancel' : 'elim.none';
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // While a card is still to draw or publish, that button is the primary; the night is called after it.
  const draw = todaysDraw(game);
  const cardOpen = !!out && (draw ? !draw.published : !!nextCard(game));
  const names = out ? [playerOf(game, out.playerId).name] : [];
  return (
    <>
      <div className="god-scroll day" data-screen="day" data-stage="over">
        <NarrationLine game={game} event={event} names={names} className="narration narration--day" />
        {out?.cause === 'lottery' && day.lottery?.redIndex !== undefined && <LotteryCards god={god} />}
        {/* The key drops a picked player or role when the card is undone (S25). */}
        {out && <LastMove key={draw?.card ?? 'none'} god={god} slot={slot} />}
      </div>
      <div className="god-actions">
        {toast}
        <div className="god-actions__slot" ref={setSlot} />
        {!cardOpen && (
          <button className="btn btn--primary" type="button" data-action="night" onClick={() => god.send('callNight')}>
            {t('god.day.night')}
          </button>
        )}
      </div>
    </>
  );
}
