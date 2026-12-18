// The "done · undo" toast: 5 s, only while the undo target is God's own last command, so a phone's join is never
// undone by mistake. Undoing a deal needs the hold, and says that the phones showed the roles only when some phone did (automatic
// dealing with a claimed player). The slot keeps its height, so no button moves under a thumb.
import { useEffect, useState } from 'react';
import { t } from '../shared/i18n.ts';
import { HoldButton } from '../shared/ui/HoldButton.tsx';
import type { God, Sent } from './useGod.ts';

export const UNDO_MS = 5000;

export function UndoToast({ god, last }: { god: God; last: Sent | null }) {
  const [expired, setExpired] = useState<string | null>(null);
  const [holding, setHolding] = useState(false);
  const mine = last && god.view.undo?.commandId === last.id ? last : null;
  const id = mine?.id;
  useEffect(() => {
    if (!id || holding) return;
    const h = setTimeout(() => setExpired(id), UNDO_MS);
    return () => clearTimeout(h);
  }, [id, holding]);
  const shown = mine && expired !== mine.id ? mine : null;
  const deal = shown?.type === 'deal';
  const onPhones = deal && god.view.game?.settings.dealing === 'auto' && god.view.claimed.length > 0;
  return (
    <div className="toast-slot">
      {shown && (
        <div className={deal ? 'undo-toast undo-toast--hold' : 'undo-toast'} role="status" key={shown.id}>
          <span className="undo-toast__text">{onPhones ? t('god.dealUndo') : t('god.done')}</span>
          {deal ? (
            <HoldButton className="btn undo-btn" onHold={() => god.send('undo')} onHoldingChange={setHolding}>
              {t('god.undo')}
            </HoldButton>
          ) : (
            <button className="btn undo-btn" type="button" onClick={() => god.send('undo')}>
              {t('god.undo')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
