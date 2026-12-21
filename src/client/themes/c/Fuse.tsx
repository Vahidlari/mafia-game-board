// Theme C's fuse (S16 decision 6): a bar that burns down from the inline-start side, ink, stamp red in the last ten
// seconds, with big Markazi digits under it. The bar's length is its inline-size (remaining / duration). There is no
// easing on length or colour, so a test reads them exactly, and no animation. Same data hooks as theme B's ring.
// On the laptop it is the speaker's case file: his polaroid, name and seat, then the fuse.
import type { ReactNode } from 'react';
import type { TimerView } from '../../../views/types.ts';
import { formatClock } from '../../shared/format.ts';
import { t } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { useRemaining } from '../../shared/useRemaining.ts';
import { Avatar } from '../../shared/ui/Avatar.tsx';

type Props = {
  timer?: TimerView;
  offsetMs: number;
  size: 'phone' | 'tv';
  label?: string;
  who?: { name: string; seat: number | null; avatar: string | null };
  /** Shown instead of the digits when there is no timer. */
  idle?: ReactNode;
  /** Shown instead of the digits when the own time is up. */
  over?: string;
  /** The case file's own lines (the challenge pill), under the name. */
  note?: ReactNode;
};

export function Fuse({ timer, offsetMs, size, label, who, idle, over, note }: Props) {
  const { left, paused, last10 } = useRemaining(timer, offsetMs);
  const fraction = timer && timer.durationMs > 0 ? Math.max(0, Math.min(1, left / timer.durationMs)) : 0;
  const up = !!timer && !paused && left <= 0;
  return (
    <div
      className="c-fuse"
      data-ring
      data-size={size}
      data-remaining-ms={timer ? String(Math.round(left)) : undefined}
      data-last10={last10 ? '' : undefined}
      data-paused={paused ? '' : undefined}
    >
      {who && size === 'tv' && who.seat !== null && <span className="c-file__tab">{t('public.caseFile', { n: who.seat })}</span>}
      <div className="c-fuse__row">
        {who && (
          <div className="c-fuse__who" data-long={[...who.name].length > 7 ? '' : undefined}>
            <span className="c-fuse__photo">
              <Avatar name={who.name} avatar={who.avatar} />
            </span>
            <div className="c-fuse__names">
              <span data-ring-who>
                <Name>{who.name}</Name>
              </span>
              {who.seat !== null && <small data-ring-seat>{t('player.seat', { n: who.seat })}</small>}
              {note}
            </div>
          </div>
        )}
        <div className="c-fuse__timer">
          {label && <div className="c-fuse__label">{label}</div>}
          {!timer && <div className="c-fuse__text">{idle}</div>}
          {timer && up && over && <div className="c-fuse__text">{over}</div>}
          {timer && !(up && over) && (
            <>
              <div className="c-fuse__digits">{formatClock(left)}</div>
              {paused && <div className="c-fuse__sub">{t('timer.paused')}</div>}
            </>
          )}
        </div>
      </div>
      <div className="c-fuse__track" aria-hidden="true">
        <div className="c-fuse__bar" style={{ inlineSize: `${fraction * 100}%` }} />
      </div>
    </div>
  );
}
