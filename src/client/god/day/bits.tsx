// Small pieces the day screens share: finding a player, a row of names, the avatar-seat-name block, a clock tick.
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { toFaDigits } from '../../shared/format.ts';
import { Name } from '../../shared/Name.tsx';
import { Avatar } from '../../shared/ui/Avatar.tsx';
import type { Game, Player, PlayerId } from '../types.ts';

export const playerOf = (game: Game, id: PlayerId): Player => game.players.find((p) => p.id === id) as Player;

/** Names joined with the Persian comma, each isolated. */
export function Names({ game, ids }: { game: Game; ids: PlayerId[] }): ReactNode {
  return ids.map((id, i) => (
    <Fragment key={id}>
      {i > 0 && '، '}
      <Name>{playerOf(game, id).name}</Name>
    </Fragment>
  ));
}

/** The seat number, the small avatar and the name. */
export function Who({ game, id, small = true }: { game: Game; id: PlayerId; small?: boolean }) {
  const p = playerOf(game, id);
  return (
    <span className={small ? 'who who--small' : 'who'}>
      <Avatar name={p.name} avatar={p.avatar} />
      <span className="seat__n">{toFaDigits(p.seat ?? 0)}</span>
      <span className="who__name">
        <Name>{p.name}</Name>
      </span>
    </span>
  );
}

/** The local clock, redrawn each animation frame while `active`. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!active) return;
    let raf = 0;
    const tick = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return now;
}

export const Icon = ({ name }: { name: 'spoke' | 'took' | 'silenced' | 'timer' | 'minus' | 'plus' }) => {
  const paths: Record<typeof name, ReactNode> = {
    spoke: <path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />,
    took: (
      <>
        <circle cx="12" cy="13" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 9v4l2.5 2M9.5 3.5h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    silenced: (
      <>
        <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4Z" fill="currentColor" />
        <path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    timer: (
      <>
        <circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 9.5v4.5l3 1.8M9.5 3h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    minus: <path d="M6 12h12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />,
    plus: <path d="M6 12h12M12 6v12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />,
  };
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="icon">
      {paths[name]}
    </svg>
  );
};
