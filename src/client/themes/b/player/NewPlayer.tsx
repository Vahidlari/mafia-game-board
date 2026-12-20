// A new player: a name, and a photo (camera or gallery) or, once there is art, one of the set avatars.
import { useEffect, useState, type FormEvent } from 'react';
import type { Join } from '../../../player/useJoin.ts';
import { artIds, artUrl } from '../../../shared/art.ts';
import { t } from '../../../shared/i18n.ts';
import { shrinkPhoto } from '../../../shared/photo.ts';
import { reasonText } from '../../../shared/reason.ts';
import { Sheet } from '../../../shared/ui/Sheet.tsx';

export function NewPlayer({ join, onClose }: { join: Join; onClose(): void }) {
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [set, setSet] = useState<string | null>(null);
  const [shrinking, setShrinking] = useState(false);
  const [bad, setBad] = useState(false);
  const avatars = artIds('avatars');

  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.url);
  }, [photo]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    join.clearRefusal();
    setBad(false);
    setShrinking(true);
    const blob = await shrinkPhoto(file);
    setShrinking(false);
    if (!blob) {
      setBad(true);
      return;
    }
    setPhoto({ blob, url: URL.createObjectURL(blob) });
    setSet(null);
  };

  const ready = name.trim() !== '' && !shrinking && !join.pending;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ready) join.create(name.trim(), set ? `set:${set}` : null, photo?.blob ?? null);
  };

  return (
    <Sheet name="new" onClose={onClose}>
      <form className="b-new" onSubmit={submit}>
        <h2 className="b-heading">{t('player.join.new')}</h2>
        <label className="b-label" htmlFor="new-player-name">
          {t('player.new.name')}
        </label>
        <input
          id="new-player-name"
          className="b-input"
          value={name}
          maxLength={12}
          autoComplete="off"
          dir="auto"
          data-latin="name"
          onChange={(e) => {
            join.clearRefusal();
            setName(e.target.value);
          }}
        />
        {join.refusal && (
          <p className="join-refusal" role="alert">
            {reasonText('refusal', join.refusal)}
          </p>
        )}
        <div className="b-photo">
          {photo && <img className="avatar avatar__img" src={photo.url} alt="" />}
          <label className="btn b-file">
            {t(photo ? 'player.new.photoAgain' : 'player.new.photo')}
            <input type="file" accept="image/*" onChange={(e) => void pick(e.target.files?.[0])} />
          </label>
        </div>
        {avatars.length > 0 && (
          <>
            <p className="b-label">{t('player.new.pick')}</p>
            <div className="b-picker">
              {avatars.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="b-pick"
                  aria-pressed={set === id}
                  onClick={() => {
                    setSet(set === id ? null : id);
                    setPhoto(null);
                  }}
                >
                  <img className="avatar avatar__img" src={artUrl('avatars', id) ?? ''} alt="" />
                </button>
              ))}
            </div>
          </>
        )}
        {bad && (
          <p className="join-refusal" role="alert">
            {t('refusal.badImage')}
          </p>
        )}
        {shrinking && <p className="b-hint">{t('player.new.busy')}</p>}
        <button className="btn btn--primary" type="submit" data-action="go" disabled={!ready}>
          {t('player.new.go')}
        </button>
      </form>
    </Sheet>
  );
}
