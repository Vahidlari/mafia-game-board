// Night n >= 1 (F2): the script one step at a time, then the resolution. The overview is a night-only sheet.
import { useState, type ReactNode } from 'react';
import { t } from '../../shared/i18n.ts';
import type { GameGod, Sent } from '../useGod.ts';
import { Overview } from './Overview.tsx';
import { Resolution } from './Resolution.tsx';
import { Step } from './Step.tsx';

export function Night({ god, last, toast }: { god: GameGod; last: Sent | null; toast: ReactNode }) {
  const night = god.game.night;
  const [overview, setOverview] = useState(false);
  if (!night) return null;
  // In the bottom bar, beside the primary button, within reach of the thumb.
  const tools = (
    <button className="btn night-tools__btn" type="button" data-action="overview" onClick={() => setOverview(true)}>
      {t('god.night.overview')}
    </button>
  );
  return (
    <>
      {night.cursor < night.steps.length ? (
        <Step key={night.cursor} god={god} last={last} toast={toast} tools={tools} />
      ) : (
        <Resolution god={god} toast={toast} tools={tools} />
      )}
      {overview && <Overview game={god.game} onClose={() => setOverview(false)} />}
    </>
  );
}
