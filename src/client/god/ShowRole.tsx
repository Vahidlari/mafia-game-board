// "Show one role" for a player without a phone (UX8): pick a name, hand the phone over, the card shows the role
// only while it is held. Release, or 4 s, returns to the console.
import { useEffect, useState } from 'react';
import { roleOf } from '../../engine/index.ts';
import { roleCard } from '../shared/content.ts';
import { t, Text } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import { Avatar } from '../shared/ui/Avatar.tsx';
import { Emblem } from '../shared/ui/Emblem.tsx';
import { RolePortrait } from '../shared/ui/RolePortrait.tsx';
import { usePortrait } from '../shared/ui/usePortrait.ts';
import { Sheet } from '../shared/ui/Sheet.tsx';
import { Star } from './Create.tsx';
import type { Player } from './types.ts';
import type { GameGod } from './useGod.ts';

export const REVEAL_MS = 4000;

export function ShowRole({ god, onClose }: { god: GameGod; onClose(): void }) {
  const { game, view } = god;
  const [picked, setPicked] = useState<Player | null>(null);
  if (!picked) {
    const unclaimedFirst = game.players
      .filter((p) => roleOf(game, p.id))
      .sort((a, b) => Number(view.claimed.includes(a.id)) - Number(view.claimed.includes(b.id)) || (a.seat ?? 0) - (b.seat ?? 0));
    return (
      <Sheet name="show-pick" onClose={onClose}>
        <p className="sheet__label">{t('god.show.pick')}</p>
        <div className="tiles">
          {unclaimedFirst.map((p) => (
            <button className="tile" type="button" key={p.id} data-pick={p.id} onClick={() => setPicked(p)}>
              <Avatar name={p.name} avatar={p.avatar} />
              <span className="tile__name">
                <Name>{p.name}</Name>
              </span>
              <span className="tile__sub">{t(view.claimed.includes(p.id) ? 'god.lobby.hasPhone' : 'god.lobby.noPhone')}</span>
            </button>
          ))}
        </div>
      </Sheet>
    );
  }
  return <RoleCard god={god} player={picked} onClose={onClose} />;
}

function RoleCard({ god, player, onClose }: { god: GameGod; player: Player; onClose(): void }) {
  const [held, setHeld] = useState(false);
  const role = roleOf(god.game, player.id);
  const portrait = usePortrait(role ?? undefined);
  useEffect(() => {
    if (!held) return;
    const h = setTimeout(onClose, REVEAL_MS);
    return () => clearTimeout(h);
  }, [held]);
  const release = () => held && onClose();
  return (
    <div className="showrole" data-screen="showrole" role="dialog" aria-modal="true">
      <p className="showrole__hand">
        <Text k="god.show.hand" params={{ name: <Name>{player.name}</Name> }} />
      </p>
      <div
        className={held ? 'show-card role-face' : 'show-card'}
        data-held={held ? '' : undefined}
        role="button"
        tabIndex={0}
        onPointerDown={() => setHeld(true)}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setHeld(true)}
        onKeyUp={release}
        onContextMenu={(e) => e.preventDefault()}
      >
        {held && role ? (
          <>
            <RolePortrait role={role} theme={god.game.theme} url={portrait.url} ready={portrait.ready} />
            <div className="role-face__id">
              <Emblem id={role} />
            </div>
            <p className="show-card__text">{roleCard(role)}</p>
          </>
        ) : (
          <>
            <Star />
            <p className="show-card__text">{t('god.show.hold')}</p>
          </>
        )}
      </div>
      <button className="btn btn--god" type="button" onClick={onClose}>
        {t('common.cancel')}
      </button>
    </div>
  );
}
