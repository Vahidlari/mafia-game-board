// Who are you? Saved profiles as arched tiles, the remembered one first, and a new player (UX8).
import { useState } from 'react';
import type { JoinView } from '../../../../views/types.ts';
import { isLast, lastProfile, type Join as JoinState } from '../../../player/useJoin.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { reasonText } from '../../../shared/reason.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { Star } from '../Star.tsx';
import { NewPlayer } from './NewPlayer.tsx';

type Props = { view: JoinView; join: JoinState; status: Status; closed: boolean };

function hint(view: JoinView, closed: boolean): string {
  if (view.game === 'none') return t(closed ? 'player.join.closed' : 'player.join.none');
  if (view.game === 'lobby') return t('player.join.hint');
  return t(view.profiles.some((p) => !p.claimed) ? 'player.join.running' : 'player.join.allTaken');
}

export function Join({ view, join, status, closed }: Props) {
  const [adding, setAdding] = useState(false);
  const last = lastProfile();
  const profiles = [...view.profiles].sort((a, b) => Number(isLast(b, last)) - Number(isLast(a, last)));
  const open = (next: boolean) => {
    join.clearRefusal();
    setAdding(next);
  };
  return (
    <div className="b-screen" data-screen="join">
      <header className="topbar">
        <h1 className="title">{t('player.join.title')}</h1>
        <ConnDot status={status} />
      </header>
      {view.game === 'none' ? (
        <div className="b-waiting">
          <Star />
          <p>{hint(view, closed)}</p>
        </div>
      ) : (
        <>
          <p className="b-hint">{hint(view, closed)}</p>
          <div className="b-tiles">
            {profiles.map((p) => (
              <button key={p.profileId} type="button" className="b-tile" data-profile={p.profileId} data-last={isLast(p, last) ? '' : undefined} disabled={p.claimed || join.pending} onClick={() => join.claim(p)}>
                <Avatar name={p.name} avatar={p.avatar} />
                <Name>{p.name}</Name>
                {p.claimed ? <small>{t('player.join.taken')}</small> : isLast(p, last) && <small>{t('player.join.last')}</small>}
              </button>
            ))}
            {view.game === 'lobby' && (
              <button type="button" className="b-tile b-tile--new" data-action="new-player" disabled={join.pending} onClick={() => open(true)}>
                <span className="avatar" aria-hidden="true">
                  +
                </span>
                <span>{t('player.join.new')}</span>
              </button>
            )}
          </div>
          {!adding && join.refusal && (
            <p className="join-refusal" role="alert">
              {reasonText('refusal', join.refusal)}
            </p>
          )}
        </>
      )}
      {adding && view.game === 'lobby' && <NewPlayer join={join} onClose={() => open(false)} />}
    </div>
  );
}
