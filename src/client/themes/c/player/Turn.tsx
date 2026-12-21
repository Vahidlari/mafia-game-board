// Your own turn: the title, the big digits and the fuse (S16).
import type { PlayerView, TimerView } from '../../../../views/types.ts';
import { t } from '../../../shared/i18n.ts';
import type { Status } from '../../../shared/net/index.ts';
import { Fuse } from '../Fuse.tsx';
import { Head } from './Head.tsx';
import { isSilenced } from './Speaking.tsx';

type Props = { view: PlayerView; me: NonNullable<PlayerView['me']>; timer: TimerView; offsetMs: number; status: Status };

export function Turn({ view, me, timer, offsetMs, status }: Props) {
  const silentDefense = timer.kind === 'defense' && isSilenced(view);
  const waiting = timer.kind === 'long' && timer.pausedRemainingMs !== undefined;
  return (
    <div className="c-screen c-turn" data-screen="turn" data-layout="c" data-kind={timer.kind}>
      <Head view={view} me={me} status={status} />
      <h2 className="c-turn__title" data-turn-title>
        {t(`player.turn.${timer.kind}`)}
      </h2>
      <div className="c-desk">
        <Fuse timer={timer} offsetMs={offsetMs} size="phone" label={t(`public.timer.${timer.kind}`)} over={t('player.turn.over')} />
      </div>
      {silentDefense && (
        <p className="c-turn__line" data-turn-silent>
          {t('player.turn.silent')}
        </p>
      )}
      {waiting && (
        <p className="c-turn__line" data-turn-waiting>
          {t('player.turn.waiting')}
        </p>
      )}
      {timer.kind === 'long' && !waiting && (
        <p className="c-turn__line" data-turn-hint>
          {t('player.turn.hint')}
        </p>
      )}
    </div>
  );
}
