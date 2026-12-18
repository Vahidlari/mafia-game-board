// The console menu: show one role (from dealing on) and close game (any phase, hold).
import { useState } from 'react';
import { roleOf } from '../../engine/index.ts';
import { t } from '../shared/i18n.ts';
import { HoldButton } from '../shared/ui/HoldButton.tsx';
import { Sheet } from '../shared/ui/Sheet.tsx';
import { ShowRole } from './ShowRole.tsx';
import type { GameGod } from './useGod.ts';

export function Menu({ god, onClose }: { god: GameGod; onClose(): void }) {
  const [showing, setShowing] = useState(false);
  const [holding, setHolding] = useState(false);
  const canShow = god.game.players.some((p) => roleOf(god.game, p.id));
  if (showing) return <ShowRole god={god} onClose={onClose} />;
  return (
    <Sheet name="menu" onClose={onClose}>
      {canShow && (
        <button className="btn btn--god" type="button" data-action="show-role" onClick={() => setShowing(true)}>
          {t('god.show.menu')}
        </button>
      )}
      <HoldButton
        className="btn btn--god btn--reject"
        action="close-game"
        onHoldingChange={setHolding}
        onHold={() => {
          god.send('closeGame');
          onClose();
        }}
      >
        {t('god.closeGame')}
      </HoldButton>
      {/* The space is kept, so the button does not move away from the finger. */}
      <p className="hint" style={{ visibility: holding ? 'visible' : 'hidden' }}>
        {t('god.closeGameHold')}
      </p>
    </Sheet>
  );
}
