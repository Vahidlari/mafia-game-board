// One night step (spec 6A): the narrator line, who wakes, the tiles in seat order, the hint of the chosen tile
// and Next. Advice, greyed tiles and the Detective's answer all come from the engine.
import type { ReactNode } from 'react';
import { advise, holderOf, inputAt, roleOf, ROLES, sideOf, validInputAt, type Chip } from '../../../engine/index.ts';
import { cardName, roleName } from '../../shared/content.ts';
import { toFaDigits } from '../../shared/format.ts';
import { t, Text } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { Emblem } from '../../shared/ui/Emblem.tsx';
import { useFastMode } from '../fast.ts';
import { NarrationLine } from '../NarrationLine.tsx';
import { Register } from '../Register.tsx';
import type { Player } from '../types.ts';
import type { GameGod, Sent } from '../useGod.ts';
import { useFastAdvance } from './fast.ts';
import { PauseBar } from './PauseBar.tsx';

const isAnswer = (c: Chip) => c.key === 'answerMafia' || c.key === 'answerCitizen';

const Chips = ({ list }: { list: Chip[] }) => (
  <ul className="night-chips">
    {list.map((c) => (
      <li key={c.key} className="night-chip" data-tone={c.tone}>
        {t(`chip.${c.key}`, c.params)}
      </li>
    ))}
  </ul>
);

export function Step({ god, last, toast, tools }: { god: GameGod; last: Sent | null; toast: ReactNode; tools: ReactNode }) {
  const { game } = god;
  const night = game.night as NonNullable<typeof game.night>;
  const i = night.cursor;
  const step = night.steps[i];
  const intro = step.kind === 'introMafia' || step.kind === 'introRole';
  const advice = advise(game, i);
  const action = step.kind === 'role' ? ROLES[step.roleId].action : null;
  // Never on the mafia step (UX16: God confirms the shot with the button), a fake wake, the Detective's step (God
  // gestures the answer) or a registration step.
  const [fast] = useFastMode(game);
  useFastAdvance(god, last, fast && !intro && step.kind !== 'mafia' && !advice.fake && action?.kind !== 'ask');

  const players = game.seats.map((id) => game.players.find((p) => p.id === id) as Player);
  const byId = (id: string) => players.find((p) => p.id === id) as Player;
  const stored = validInputAt(game, i) ?? inputAt(game, i);
  const input = validInputAt(game, i);
  const set = (target: string | null, option?: 'use') =>
    god.send('setNightInput', { step: advice.key, choice: option ? { target, option } : { target } });

  const slot = step.kind === 'role' ? step.roleId : step.kind === 'card' ? 'cardDrawer' : 'mafia';
  const noTargets = action?.targets === 'none';
  const tiles = noTargets ? [] : advice.tiles;
  const chosen = input?.target ? tiles.find((x) => x.playerId === input.target) : undefined;
  const notes = advice.notes.filter((c) => !isAnswer(c));
  const noShot = step.kind === 'mafia' || (step.kind === 'card' && step.card === 'finalShot');

  // UX16: on the mafia step the button says what it confirms.
  const nextLabel = () => {
    if (step.kind !== 'mafia' || !input) return t('god.next');
    if (!input.target) return t('god.night.confirmNoShot');
    return (
      <span className="shot-label">
        <Text k="god.night.confirmShot" params={{ name: <Name>{byId(input.target).name}</Name> }} />
      </span>
    );
  };

  const wakes = (): Player[] => {
    if (step.kind === 'card') return [byId(step.playerId)];
    if (step.kind === 'mafia') return players.filter((p) => p.alive && sideOf(roleOf(game, p.id) ?? 'simpleCitizen') === 'mafia');
    const holder = step.kind === 'role' ? holderOf(game, step.roleId) : undefined;
    return holder ? [holder] : [];
  };

  return (
    <>
      <div className="god-scroll night-step" data-screen="night-step" data-step={advice.key}>
        {i === 0 && !intro && <NarrationLine game={game} event="nightFall" className="narration narration--aside" />}
        {step.kind === 'introMafia' && <NarrationLine game={game} event="wake.introMafia" />}
        {step.kind === 'introRole' && <NarrationLine game={game} event={`wake.${step.roleId}`} />}
        {intro && <Register god={god} players={players} target={step.kind === 'introRole' ? step.roleId : null} />}
        {!intro && (
          <>
            <NarrationLine game={game} event={`wake.${slot}`} />
            {(step.kind === 'mafia' || step.kind === 'card') && (
              <NarrationLine game={game} event={step.kind === 'mafia' ? 'ask.mafia' : 'ask.cardDrawer'} className="narration narration--aside" />
            )}
            {advice.fake && (
              <p className="fake-banner" data-fake>
                {t(`fake.${advice.fake.key}`)}
              </p>
            )}
            <ul className="wakes">
              {wakes().map((p) => {
                const role = roleOf(game, p.id);
                return (
                  <li key={p.id}>
                    <span className="seat__n">{toFaDigits(p.seat ?? 0)}</span>
                    <Name>{p.name}</Name>
                    {!p.alive && <span className="wakes__tag">{t('god.night.out')}</span>}
                    {role && <Emblem id={role} />}
                  </li>
                );
              })}
              {step.kind === 'role' && wakes().length === 0 && <li>{roleName(step.roleId)}</li>}
            </ul>
            {step.kind === 'card' && <p className="wakes__card">{t('god.night.card', { card: cardName(step.card) })}</p>}
            {notes.length > 0 && <Chips list={notes} />}
            {advice.answer && (
              <p className="answer" data-answer>
                {t(advice.answer === 'mafia' ? 'chip.answerMafia' : 'chip.answerCitizen')}
              </p>
            )}
            <div className="tiles">
              {tiles.map((tile) => {
                const p = byId(tile.playerId);
                return (
                  <button
                    className="tile"
                    type="button"
                    key={p.id}
                    data-tile={p.id}
                    disabled={!!tile.disabled}
                    aria-pressed={stored?.target === p.id && !tile.disabled}
                    onClick={() => set(p.id)}
                  >
                    <span className="tile__name">
                      <Name>{p.name}</Name>
                    </span>
                    <span className="tile__sub">{toFaDigits(p.seat ?? 0)}</span>
                    {tile.disabled && <span className="tile__why">{t(`disabled.${tile.disabled.key}`)}</span>}
                  </button>
                );
              })}
              {noTargets && (
                <button className="tile tile--wide" type="button" data-option="use" aria-pressed={stored?.option === 'use'} onClick={() => set(null, 'use')}>
                  <span className="tile__name">{t(action?.kind === 'sacrifice' ? 'god.night.useSacrifice' : 'god.night.useInquiry')}</span>
                </button>
              )}
              <button
                className="tile tile--none"
                type="button"
                data-tile="none"
                aria-pressed={!!stored && stored.target === null && !stored.option}
                onClick={() => set(null)}
              >
                <span className="tile__name">{t(noShot ? 'god.night.noShot' : 'god.night.noAction')}</span>
              </button>
            </div>
            <NarrationLine game={game} event={`sleep.${slot}`} className="narration narration--aside" />
          </>
        )}
      </div>
      <div className="god-actions">
        {chosen && chosen.chips.some((c) => !isAnswer(c)) && (
          <div data-hint>
            <p className="night-hint__name">
              <Name>{byId(chosen.playerId).name}</Name>
            </p>
            <Chips list={chosen.chips.filter((c) => !isAnswer(c))} />
          </div>
        )}
        {advice.fake && <PauseBar ms={advice.pauseMs} />}
        {toast}
        <div className="night-bar">
          <button className="btn btn--primary" type="button" data-action="next" onClick={() => god.send('advanceStep')}>
            {nextLabel()}
          </button>
          {tools}
        </div>
      </div>
    </>
  );
}
