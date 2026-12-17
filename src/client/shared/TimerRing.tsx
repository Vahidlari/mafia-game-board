import { useEffect, useState } from 'react';
import type { DemoTimer } from '../../protocol/netcheck.ts';
import { formatClock } from './format.ts';
import { t } from './i18n.ts';
import { remainingMs } from './net/index.ts';

const R = 120;
const CIRC = 2 * Math.PI * R;

/** The arched ring timer: drawn each animation frame from the server timer and the clock offset. */
export function TimerRing({ timer, offsetMs }: { timer: DemoTimer | null; offsetMs: number }) {
  const running = !!timer && !timer.ended && timer.endsAt !== undefined;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    let raf = 0;
    const tick = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, timer]);

  const left = timer ? remainingMs(timer, offsetMs, now) : 0;
  const ended = !!timer?.ended;
  const paused = !!timer && !ended && timer.pausedRemainingMs !== undefined;
  const last10 = !!timer && !ended && left > 0 && left <= 10_000;
  const fraction = timer && timer.durationMs > 0 && !ended ? Math.min(1, left / timer.durationMs) : 0;

  return (
    <div
      className="timer"
      data-remaining-ms={timer ? String(Math.round(left)) : undefined}
      data-last10={last10 ? '' : undefined}
      data-ended={ended ? '' : undefined}
      data-paused={paused ? '' : undefined}
    >
      <div className="timer__label">{t('timer.label')}</div>
      <div className="timer__arch">
        <div className="timer__ring" aria-hidden="true">
          <svg viewBox="0 0 260 260">
            <circle className="timer__track" cx="130" cy="130" r={R} fill="none" strokeWidth="7" />
            <circle
              className="timer__bar"
              cx="130"
              cy="130"
              r={R}
              fill="none"
              strokeWidth="7"
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC * (1 - fraction)}
            />
          </svg>
        </div>
        {!timer && <div className="timer__text">{t('timer.waiting')}</div>}
        {timer && ended && <div className="timer__text">{t('timer.ended')}</div>}
        {timer && !ended && (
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
