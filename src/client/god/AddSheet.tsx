// A phoneless player: a saved profile that is not in the game, or a new name. Saved profiles can also be renamed
// or deleted (hold) here.
import { useEffect, useState } from 'react';
import { t } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import { Avatar } from '../shared/ui/Avatar.tsx';
import { HoldButton } from '../shared/ui/HoldButton.tsx';
import { Sheet } from '../shared/ui/Sheet.tsx';
import type { GameGod } from './useGod.ts';

const MAX_NAME = 12;

export function AddSheet({ god, onClose }: { god: GameGod; onClose(): void }) {
  const { game, view } = god;
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<{ profileId: string; name: string } | null>(null);
  const [before] = useState(game.players.length);
  // Close once the player is in; a refusal (a taken name) leaves the sheet open under its toast.
  useEffect(() => {
    if (game.players.length > before) onClose();
  }, [game.players.length]);
  const free = view.profiles.filter((p) => !game.players.some((x) => x.profileId === p.profileId));
  return (
    <Sheet name="add" onClose={onClose}>
      {free.length > 0 && (
        <>
          <p className="sheet__label">{t('god.add.saved')}</p>
          <ul className="profiles">
            {free.map((p) => (
              <li key={p.profileId}>
                <div className="profile">
                  <button className="profile__add" type="button" data-profile={p.profileId} onClick={() => god.send('addPlayer', { profileId: p.profileId })}>
                    <Avatar name={p.name} avatar={p.avatar} />
                    <span className="profile__who">
                      <Name>{p.name}</Name>
                      {p.games !== undefined && (
                        <span className="profile__games" data-profile-games>
                          {t('god.history.games', { n: p.games })}
                        </span>
                      )}
                    </span>
                  </button>
                  <button
                    className="btn profile__edit"
                    type="button"
                    aria-expanded={editing?.profileId === p.profileId}
                    onClick={() => setEditing(editing?.profileId === p.profileId ? null : { profileId: p.profileId, name: p.name })}
                  >
                    {t('god.profile.edit')}
                  </button>
                </div>
                {editing?.profileId === p.profileId && (
                  <div className="profile__panel">
                    <form
                      className="name-row"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!editing.name.trim()) return;
                        god.send('editProfile', { profileId: p.profileId, name: editing.name });
                        setEditing(null);
                      }}
                    >
                      <input
                        className="name-field"
                        dir="auto"
                        data-latin="name"
                        maxLength={MAX_NAME}
                        value={editing.name}
                        aria-label={t('god.add.name')}
                        onChange={(e) => setEditing({ profileId: p.profileId, name: e.target.value })}
                      />
                      <button className="btn btn--god" type="submit" disabled={!editing.name.trim()}>
                        {t('god.profile.save')}
                      </button>
                    </form>
                    <HoldButton className="btn btn--god btn--reject" action="delete-profile" onHold={() => god.send('deleteProfile', { profileId: p.profileId })}>
                      {t('god.profile.delete')}
                    </HoldButton>
                    <p className="hint">{t('god.profile.deleteHold')}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="sheet__label">{t('god.add.new')}</p>
      <form
        className="name-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) god.send('addPlayer', { newProfile: { name, avatar: null } });
        }}
      >
        <input
          id="new-name"
          className="name-field"
          dir="auto"
          data-latin="name"
          autoComplete="off"
          maxLength={MAX_NAME}
          placeholder={t('god.add.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn btn--god add-go" type="submit" disabled={!name.trim()}>
          {t('god.add.go')}
        </button>
      </form>
    </Sheet>
  );
}
