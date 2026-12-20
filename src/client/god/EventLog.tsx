// The last ten events as plain labels, without names or roles, so it is safe to open by day. Undo sits on the
// newest only (UX5).
import type { GameEvent } from '../../engine/index.ts';
import { t } from '../shared/i18n.ts';
import { HoldButton } from '../shared/ui/HoldButton.tsx';
import { Sheet } from '../shared/ui/Sheet.tsx';
import { HOLD_EVENTS } from './undo.ts';
import type { God } from './useGod.ts';

const SHOWN = 10;
const LABELLED: readonly string[] = [
  'NightStarted',
  'NightCalled',
  'NightInputSet',
  'NightStepAdvanced',
  'OutcomeOverridden',
  'NightConfirmed',
  'MorningItemPublished',
  'RoleRegistered',
  'DayStarted',
] satisfies GameEvent['type'][];

export function EventLog({ god, onClose }: { god: God; onClose(): void }) {
  const events = god.view.log.slice(-SHOWN).reverse();
  const undo = god.view.undo;
  const held = !!undo && HOLD_EVENTS.includes(undo.type);
  return (
    <Sheet name="log" onClose={onClose}>
      <h2 className="heading">{t('god.log.open')}</h2>
      {events.length === 0 && <p className="hint">{t('god.log.empty')}</p>}
      {held && <p className="hint">{t('god.holdUndo')}</p>}
      <ol className="log">
        {events.map((e, i) => (
          <li key={e.seq}>
            <span>{t(`god.event.${LABELLED.includes(e.type) ? e.type : 'other'}`)}</span>
            {i === 0 &&
              undo &&
              (held ? (
                <HoldButton className="btn undo-btn" action="log-undo" onHold={() => god.send('undo')}>
                  {t('god.undo')}
                </HoldButton>
              ) : (
                <button className="btn undo-btn" type="button" data-action="log-undo" onClick={() => god.send('undo')}>
                  {t('god.undo')}
                </button>
              ))}
          </li>
        ))}
      </ol>
    </Sheet>
  );
}
