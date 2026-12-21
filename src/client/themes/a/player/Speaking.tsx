// Home's lines by day: whose turn it is (not yours) and that you are silenced today.
import type { PlayerView } from '../../../../views/types.ts';
import { Text, t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';

/** Silenced today: God has published «silenced» and the list holds you. */
export const isSilenced = (view: PlayerView): boolean =>
  !!view.me && !!view.morning?.some((m) => m.item === 'silenced' && m.players?.includes(view.me?.id as string));

export function Speaking({ view }: { view: PlayerView }) {
  const speaker = view.phase === 'day' && !view.ended && view.speaker !== view.me?.id ? view.roster?.find((p) => p.id === view.speaker) : undefined;
  return (
    <>
      {speaker && (
        <p className="a-speaking" data-speaking-line>
          <Text k="player.speaking" params={{ name: <Name>{speaker.name}</Name> }} />
        </p>
      )}
      {view.phase === 'day' && !view.ended && isSilenced(view) && (
        <p className="a-silenced" data-silenced-line>
          {t('player.silenced')}
        </p>
      )}
    </>
  );
}
