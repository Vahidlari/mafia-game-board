// The Players tab: who is in, who has a phone, a phoneless player, the phones' address and the theme.
import { useState } from 'react';
import { t } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import { Avatar } from '../shared/ui/Avatar.tsx';
import { AddSheet } from './AddSheet.tsx';
import { PlayerSheet } from './PlayerSheet.tsx';
import { THEMES, isBuilt } from './themes.ts';
import type { Player } from './types.ts';
import type { GameGod } from './useGod.ts';

export function PlayerTile({ player, phone, onTap }: { player: Player; phone: boolean; onTap?: () => void }) {
  const body = (
    <>
      <Avatar name={player.name} avatar={player.avatar} />
      <span className="tile__name">
        <Name>{player.name}</Name>
      </span>
      <span className="tile__sub">{t(phone ? 'god.lobby.hasPhone' : 'god.lobby.noPhone')}</span>
    </>
  );
  const props = { className: 'tile', 'data-player': player.id, 'data-phone': phone ? 'yes' : 'no' };
  return onTap ? (
    <button type="button" {...props} onClick={onTap}>
      {body}
    </button>
  ) : (
    <div {...props}>{body}</div>
  );
}

export function Players({ god }: { god: GameGod }) {
  const { game, view } = god;
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const selected = game.players.find((p) => p.id === open);
  return (
    <>
      {game.players.length === 0 ? (
        <p className="empty">{t('god.lobby.empty')}</p>
      ) : (
        <div className="tiles">
          {game.players.map((p) => (
            <PlayerTile key={p.id} player={p} phone={view.claimed.includes(p.id)} onTap={() => setOpen(p.id)} />
          ))}
        </div>
      )}
      <button className="btn btn--god add-player" type="button" onClick={() => setAdding(true)}>
        {t('god.lobby.add')}
      </button>
      <div className="address">
        <div className="address__label">{t('god.lobby.address')}</div>
        <div className="address__box">
          <span dir="ltr" data-latin="address">
            {view.address}
          </span>
        </div>
      </div>
      <div className="setting">
        <div className="setting__label">{t('god.lobby.theme')}</div>
        <div className="segments">
          {THEMES.map((id) => (
            <button
              className="segment"
              type="button"
              key={id}
              aria-pressed={game.theme === id}
              disabled={!isBuilt(id)}
              onClick={() => game.theme !== id && god.send('changeTheme', { theme: id })}
            >
              {t(`theme.${id}`)}
              {!isBuilt(id) && <small>{t('theme.comingSoon')}</small>}
            </button>
          ))}
        </div>
      </div>
      {adding && <AddSheet god={god} onClose={() => setAdding(false)} />}
      {selected && <PlayerSheet god={god} player={selected} onClose={() => setOpen(null)} />}
    </>
  );
}
