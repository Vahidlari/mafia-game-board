// Press and hold for 1.5 s (UX5): the button fills while held; letting go early does nothing. Space and Enter
// work the same way.
import { useEffect, useRef, useState, type ReactNode } from 'react';

export const HOLD_MS = 1500;

type Props = {
  onHold(): void;
  onHoldingChange?(holding: boolean): void;
  className?: string;
  action?: string;
  children: ReactNode;
};

export function HoldButton({ onHold, onHoldingChange, className, action, children }: Props) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };
  const set = (next: boolean) => {
    setHolding(next);
    onHoldingChange?.(next);
  };
  const start = () => {
    if (timer.current !== null) return;
    set(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      set(false);
      onHold();
    }, HOLD_MS);
  };
  const stop = () => {
    if (timer.current === null) return;
    clear();
    set(false);
  };
  useEffect(() => clear, []);
  const isKey = (key: string) => key === ' ' || key === 'Enter';
  return (
    <button
      type="button"
      className={`hold ${className ?? ''}`}
      data-action={action}
      data-holding={holding ? '' : undefined}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if (!isKey(e.key)) return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => isKey(e.key) && stop()}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="hold__label">{children}</span>
    </button>
  );
}
