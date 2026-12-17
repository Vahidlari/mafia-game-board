import { useEffect, useState } from 'react';
import { t } from './i18n.ts';
import type { Snapshot } from './store.ts';

export const TOAST_MS = 3000;

/** The Persian reason of the last refused command, shown for 3 s. */
export function Toast({ refusal }: { refusal: Snapshot['lastRefusal'] }) {
  const [shown, setShown] = useState<Snapshot['lastRefusal']>(null);
  useEffect(() => {
    if (!refusal) return;
    setShown(refusal);
    const h = setTimeout(() => setShown(null), TOAST_MS);
    return () => clearTimeout(h);
  }, [refusal]);
  if (!shown) return null;
  return (
    <div className="toast" role="status" data-refusal={shown.key}>
      {t(`refusal.${shown.key}`)}
    </div>
  );
}
