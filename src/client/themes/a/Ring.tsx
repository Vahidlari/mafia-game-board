// Theme A's ring (S15 decision 7): a plain ring, amber, blood red in the last ten seconds, the digits in Lalezar.
// The colour has no transition, so a test reads it exactly. Same data hooks as theme B's ring.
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
  /** Shown inside the ring when there is no timer. */
  idle?: ReactNode;
  /** Shown inside the ring instead of the digits when the own time is up. */
  over?: string;
};

export function Ring({ timer, offsetMs, size, label, who, idle, over }: Props) {
  const { left, paused, last10 } = useRemaining(timer, offsetMs);
  const fraction = timer && timer.durationMs > 0 ? Math.min(1, left / timer.durationMs) : 0;
  const up = !!timer && !paused && left <= 0;
  return (
    <div
      className="a-ring"
      data-ring
      data-size={size}
      data-remaining-ms={timer ? String(Math.round(left)) : undefined}
      data-last10={last10 ? '' : undefined}
      data-paused={paused ? '' : undefined}
    >
      {label && <div className="a-ring__label">{label}</div>}
      <div className="a-ring__row">
        {who && (
          <div className="a-ring__who" data-long={[...who.name].length > 7 ? '' : undefined}>
            <span data-ring-who>
              <Name>{who.name}</Name>
            </span>
            {who.seat !== null && <small data-ring-seat>{t('player.seat', { n: who.seat })}</small>}
          </div>
        )}
        <div className="a-ring__dial">
          <svg className="a-ring__svg" viewBox="0 0 260 260" aria-hidden="true">
            <circle className="a-ring__track" cx="130" cy="130" r={R} fill="none" strokeWidth="6" />
            <circle className="a-ring__bar" cx="130" cy="130" r={R} fill="none" strokeWidth="6" strokeLinecap="round" transform="rotate(-90 130 130)" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - fraction)} />
          </svg>
          <div className="a-ring__centre">
            {!timer && <div className="a-ring__text">{idle}</div>}
            {timer && up && over && <div className="a-ring__text">{over}</div>}
            {timer && !(up && over) && (
              <>
                <div className="a-ring__digits">{formatClock(left)}</div>
                {paused && <div className="a-ring__sub">{t('timer.paused')}</div>}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
