// UX1: the win is God's private hint; only his held tap ends the game, and every role is shown after it.
import { useState } from 'react';
import { t } from '../shared/i18n.ts';
import { HoldButton } from '../shared/ui/HoldButton.tsx';
import type { Game } from './types.ts';
import type { God } from './useGod.ts';

export function WinBanner({ god, winner }: { god: God; winner: NonNullable<Game['winHint']> }) {
  const [holding, setHolding] = useState(false);
  return (
    <div className="win" role="status" data-win={winner}>
      <p className="win__text">{t(winner === 'mafia' ? 'god.win.mafia' : 'god.win.citizens')}</p>
      <HoldButton className="btn win__btn" action="end-game" onHoldingChange={setHolding} onHold={() => god.send('endGame')}>
        {t('god.win.end')}
      </HoldButton>
      {/* The space is kept, so the button does not move away from the finger. */}
      <p className="hint" style={{ visibility: holding ? 'visible' : 'hidden' }}>
        {holding ? t('god.win.hold') : ' '}
      </p>
    </div>
  );
}
