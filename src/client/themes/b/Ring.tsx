// The arched ring of the day (S14 decision 6): the remaining time of a server timer, saffron in the last ten seconds.
// The colour has no transition, so a test reads it exactly. The netcheck's `TimerRing` stays as it is.
import type { ReactNode } from 'react';
import type { TimerView } from '../../../views/types.ts';
import { formatClock } from '../../shared/format.ts';
import { t } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { useRemaining } from '../../shared/useRemaining.ts';

const R = 120;
const CIRC = 2 * Math.PI * R;

type Props = {
  timer?: TimerView;
  offsetMs: number;
  size: 'phone' | 'tv';
  label?: string;
  who?: { name: string; seat: number | null };
  /** Shown inside the arch when there is no timer. */
  idle?: ReactNode;
  /** Shown inside the arch instead of the digits when the own time is up. */
  over?: string;
};

export function Ring({ timer, offsetMs, size, label, who, idle, over }: Props) {
  const { left, paused, last10 } = useRemaining(timer, offsetMs);
  const fraction = timer && timer.durationMs > 0 ? Math.min(1, left / timer.durationMs) : 0;
  const up = !!timer && !paused && left <= 0;
  return (
    <div
      className="timer b-ring"
      data-ring
      data-size={size}
      data-remaining-ms={timer ? String(Math.round(left)) : undefined}
      data-last10={last10 ? '' : undefined}
      data-paused={paused ? '' : undefined}
    >
      {label && <div className="timer__label">{label}</div>}
      <div className="timer__arch">
        <div className="timer__ring" aria-hidden="true">
          <svg viewBox="0 0 260 260">
            <circle className="timer__track" cx="130" cy="130" r={R} fill="none" strokeWidth="7" />
            <circle className="b-ring__bar" cx="130" cy="130" r={R} fill="none" strokeWidth="7" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - fraction)} />
          </svg>
        </div>
        {who && (
          <div className="b-ring__who" data-long={[...who.name].length > 7 ? '' : undefined}>
            <span data-ring-who>
              <Name>{who.name}</Name>
            </span>
            {who.seat !== null && <small data-ring-seat>{t('player.seat', { n: who.seat })}</small>}
          </div>
        )}
        {!timer && <div className="timer__text">{idle}</div>}
        {timer && up && over && <div className="timer__text">{over}</div>}
        {timer && !(up && over) && (
          <>
            <div className="timer__digits">
              {[...formatClock(left)].map((ch, i) => (
                <span key={i} className={ch === ':' ? 'timer__colon' : 'timer__digit'}>
                  {ch}
                </span>
              ))}
            </div>
            {paused && <div className="timer__sub">{t('timer.paused')}</div>}
          </>
        )}
      </div>
    </div>
  );
}
