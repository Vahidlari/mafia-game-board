// The day's timer on God's screen: the digits from the server timer and the clock offset, the controls, and the
// long turn that waits while a challenge runs (R26).
import { remainingMs } from '../../shared/net/index.ts';
import { formatClock } from '../../shared/format.ts';
import { t, Text } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import type { Game } from '../types.ts';
import type { GameGod } from '../useGod.ts';
import { playerOf, useNow } from './bits.tsx';

export const EXTEND_MS = 15_000;

export function Clock({ god, offsetMs }: { god: GameGod; offsetMs: number }) {
  const game: Game = god.game;
  const timer = game.timer;
  const running = !!timer && timer.endsAt !== undefined;
  const now = useNow(running || !!timer?.resumes);
  if (!timer) return null;
  const left = remainingMs(timer, offsetMs, now);
  const paused = timer.pausedRemainingMs !== undefined;
  const last10 = left > 0 && left <= 10_000;
  const who = playerOf(game, timer.playerId);
  const waiting = timer.resumes;
  return (
    <section className="day-clock" data-clock data-kind={timer.kind} data-remaining-ms={String(Math.round(left))} data-paused={paused ? '' : undefined} data-last10={last10 ? '' : undefined}>
      <p className="day-clock__who">
        {timer.kind === 'challenge' ? <Text k="god.day.challengeOf" params={{ name: <Name>{who.name}</Name> }} /> : <Name>{who.name}</Name>}
      </p>
      <p className="day-clock__digits">{formatClock(left)}</p>
      {waiting && (
        <p className="day-clock__waiting" data-waiting data-remaining-ms={String(Math.round(remainingMs(waiting, offsetMs, now)))}>
          <Text k="god.day.waiting" params={{ name: <Name>{playerOf(game, waiting.playerId).name}</Name> }} />
          <span> · {formatClock(remainingMs(waiting, offsetMs, now))}</span>
        </p>
      )}
      <div className="day-clock__bar">
        <button className="btn btn--god" type="button" data-action={paused ? 'resume' : 'pause'} onClick={() => god.send(paused ? 'resumeTimer' : 'pauseTimer')}>
          {t(paused ? 'god.day.resume' : 'god.day.pause')}
        </button>
        <button className="btn btn--god" type="button" data-action="extend" onClick={() => god.send('extendTimer', { ms: EXTEND_MS })}>
          {t('god.day.extend')}
        </button>
      </div>
    </section>
  );
}
