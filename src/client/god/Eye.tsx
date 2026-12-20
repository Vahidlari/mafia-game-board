// The eye (S13 decision 7): press and hold it in the top bar, by day and in the morning, to see roles and secret
// state; let go and the sheet is gone. Pointer or Space; the sheet is only mounted while held.
import { useEffect, useRef, useState } from 'react';
import { t } from '../shared/i18n.ts';
import { Overview } from './night/Overview.tsx';
import type { Game } from './types.ts';

export function Eye({ game }: { game: Game }) {
  const [held, setHeld] = useState(false);
  const off = useRef<(() => void) | null>(null);
  const release = () => {
    off.current?.();
    off.current = null;
    setHeld(false);
  };
  const press = () => {
    if (off.current) return;
    // The sheet comes up under the finger, so the release is listened for on the window.
    const up = () => release();
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', up);
    off.current = () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', up);
    };
    setHeld(true);
  };
  useEffect(() => () => off.current?.(), []);
  return (
    <>
      <button
        className="btn eye-btn"
        type="button"
        data-action="eye"
        data-held={held ? '' : undefined}
        onPointerDown={(e) => e.button === 0 && press()}
        onKeyDown={(e) => {
          if (e.key !== ' ') return;
          e.preventDefault();
          if (!e.repeat) press();
        }}
        onKeyUp={(e) => e.key === ' ' && release()}
        onBlur={release}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7S18.5 19 12 19 1.5 12 1.5 12Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3.2" fill="currentColor" />
        </svg>
        <span>{t('god.eye')}</span>
      </button>
      {held && <Overview game={game} byDay onClose={release} />}
    </>
  );
}
