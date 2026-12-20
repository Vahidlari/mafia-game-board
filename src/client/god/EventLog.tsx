// The last ten events as plain labels, without names or roles, so it is safe to open by day. Undo sits on the
// newest only (UX5).
import type { Game, GameEvent } from '../../engine/index.ts';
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
  // The day (S13): plain labels, no names and no roles.
  'SpeakerStarted',
  'ChallengeStarted',
  'TimerPaused',
  'TimerResumed',
  'TimerExtended',
  'TimerElapsed',
  'VoteOpened',
  'VoteCountsSet',
  'VoteApplied',
  'TallyPosted',
  'MayorCalled',
  'LotteryShuffled',
  'LotteryPicked',
  'Eliminated',
  'CardDrawn',
  'CardChoiceSet',
  'CardPublished',
  'GameEnded',
] satisfies GameEvent['type'][];

/**
 * What tells rows of the same kind apart, without names or roles: the step reached or chosen in the current night,
 * counted back from its cursor; the night number for older nights.
 */
function tags(log: readonly GameEvent[], night: Game['night']): Map<number, string> {
  const out = new Map<number, string>();
  let n = night?.n ?? 0;
  let cursor = night?.cursor ?? 0;
  let current = !!night;
  const step = (i: number) =>
    i <= (night?.steps.length ?? 0) ? t('god.ribbon.step', { i, n: night?.steps.length ?? 0 }) : t('god.resolve.title');
  const older = () => (n > 0 ? t('god.phase.night', { n }) : t('god.phase.intro'));
  for (const e of [...log].reverse()) {
    if (e.type === 'NightStepAdvanced') out.set(e.seq, current ? step(cursor-- + 1) : older());
    // A choice row names the night only: its step number would hint at the role (S13 decision 9).
    else if (e.type === 'NightInputSet') out.set(e.seq, older());
    else if (e.type === 'NightStarted') {
      n = e.payload.n;
      out.set(e.seq, older());
      n -= 1;
      current = false;
    }
  }
  return out;
}

export function EventLog({ god, onClose }: { god: God; onClose(): void }) {
  const events = god.view.log.slice(-SHOWN).reverse();
  const tag = tags(god.view.log, god.view.game?.night);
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
            <span className="log__label">
              {t(`god.event.${LABELLED.includes(e.type) ? e.type : 'other'}`)}
              {tag.has(e.seq) && <small>{tag.get(e.seq)}</small>}
            </span>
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
