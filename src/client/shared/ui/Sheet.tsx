// A bottom sheet over the screen; the dark backdrop and the cancel button close it.
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../i18n.ts';

export function Sheet({ name, onClose, children }: { name: string; onClose(): void; children: ReactNode }) {
  // On the body, so no scroll area's mask or clipping reaches the sheet.
  return createPortal(
    <div className="sheet-layer">
      <div className="sheet-backdrop" aria-hidden="true" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" data-sheet={name}>
        {children}
        <button className="btn btn--god sheet__cancel" type="button" onClick={onClose}>
          {t('common.cancel')}
        </button>
      </div>
    </div>,
    document.body,
  );
}
