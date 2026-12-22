// One player in the lobby: photo, release the phone's claim, remove from this game (one tap, undoable) or delete
// for good (hold: out of the game and the saved profile gone).
import { useState } from 'react';
import { t } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import { reasonText } from '../shared/reason.ts';
import { Avatar } from '../shared/ui/Avatar.tsx';
import { HoldButton } from '../shared/ui/HoldButton.tsx';
import { Sheet } from '../shared/ui/Sheet.tsx';
import { uploadPhoto } from './photo.ts';
import type { Player } from './types.ts';
import type { GameGod } from './useGod.ts';

export function PlayerSheet({ god, player, onClose }: { god: GameGod; player: Player; onClose(): void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    const r = await uploadPhoto(file, player.profileId);
    setBusy(false);
    if (!r.ok) setError(r.key);
  };
  return (
    <Sheet name="player" onClose={onClose}>
      <div className="sheet__head">
        <Avatar name={player.name} avatar={player.avatar} />
        <h2 className="heading">
          <Name>{player.name}</Name>
        </h2>
      </div>
      <label className="btn btn--god file" data-busy={busy ? '' : undefined}>
        {t('god.player.photo')}
        <input
          type="file"
          accept="image/*"
          disabled={busy}
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      {error && <p className="why">{reasonText('refusal', { key: error })}</p>}
      {player.avatar?.startsWith('photo:') && (
        <button className="btn btn--god photo-remove" type="button" onClick={() => god.send('editProfile', { profileId: player.profileId, avatar: null })}>
          {t('god.player.noPhoto')}
        </button>
      )}
      {god.view.claimed.includes(player.id) && (
        <button
          className="btn btn--god release"
          type="button"
          onClick={() => {
            god.send('releaseClaim', { playerId: player.id });
            onClose();
          }}
        >
          {t('god.player.release')}
        </button>
      )}
      <button
        className="btn btn--god remove"
        type="button"
        onClick={() => {
          god.send('removePlayer', { playerId: player.id });
          onClose();
        }}
      >
        {t('god.player.remove')}
      </button>
      <HoldButton
        className="btn btn--god btn--reject"
        action="delete-player"
        onHold={() => {
          // In this order: the server refuses to delete a profile while its player is in the game.
          god.send('removePlayer', { playerId: player.id });
          // After an undo of an earlier delete the player is here without a saved profile.
          if (god.view.profiles.some((p) => p.profileId === player.profileId)) god.send('deleteProfile', { profileId: player.profileId });
          onClose();
        }}
      >
        {t('god.player.delete')}
      </HoldButton>
      <p className="hint">{t('god.player.deleteHold')}</p>
    </Sheet>
  );
}
