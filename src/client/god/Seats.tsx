// Seating (UX3): tap players clockwise from God's left. To move one, tap his chip and then the new seat.
import { useState } from 'react';
import { toFaDigits } from '../shared/format.ts';
import { t, Text } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import { Avatar } from '../shared/ui/Avatar.tsx';
import type { Player } from './types.ts';
import type { GameGod } from './useGod.ts';

export function Seats({ god }: { god: GameGod }) {
  const { game } = god;
  const [moving, setMoving] = useState<string | null>(null);
  const byId = (id: string) => game.players.find((p) => p.id === id) as Player;
  const unseated = game.players.filter((p) => !game.seats.includes(p.id));
  const mover = moving && game.seats.includes(moving) ? byId(moving) : null;
  const tapSeat = (id: string, seat: number) => {
    if (!mover) return setMoving(id);
    if (mover.id !== id) god.send('moveSeat', { playerId: mover.id, toSeat: seat });
    setMoving(null);
  };
  return (
    <>
      <p className="hint move-hint">
        {mover ? <Text k="god.seats.moveHint" params={{ name: <Name>{mover.name}</Name> }} /> : t('god.seats.hint')}
      </p>
      <ol className="seats">
        {game.seats.map((id, i) => (
          <li key={id}>
            <button className="seat" type="button" data-seat={i + 1} aria-pressed={moving === id} onClick={() => tapSeat(id, i + 1)}>
              <span className="seat__n">{toFaDigits(i + 1)}</span>
              <Name>{byId(id).name}</Name>
            </button>
          </li>
        ))}
      </ol>
      {game.seats.length > 0 && (
        <button className="btn undo-last" type="button" onClick={() => god.send('setSeats', { order: game.seats.slice(0, -1) })}>
          {t('god.seats.undoLast')}
        </button>
      )}
      <div className="tiles">
        {unseated.map((p) => (
          <button className="tile" type="button" key={p.id} data-unseated={p.id} onClick={() => god.send('setSeats', { order: [...game.seats, p.id] })}>
            <Avatar name={p.name} avatar={p.avatar} />
            <span className="tile__name">
              <Name>{p.name}</Name>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
