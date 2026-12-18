// The Settings tab. Every change is sent at once; refusals, warnings and the confirm button sit at the bottom.
import type { ReactNode } from 'react';
import { FIXED_ROLE_ORDER, byFixedOrder, isSpecial, sideOf, suggestedMafia } from '../../engine/index.ts';
import { cardName, roleName } from '../shared/content.ts';
import { toFaDigits } from '../shared/format.ts';
import { t } from '../shared/i18n.ts';
import { Parts } from './Parts.tsx';
import type { RoleId, Settings } from './types.ts';
import type { GameGod } from './useGod.ts';

const CARDS = ['greenPath', 'redCarpet', 'beautifulMind', 'insomnia', 'dizziness', 'finalShot'] as const;
const TIMERS = ['long', 'challenge', 'defense'] as const;
const STEP_SEC = 15;
const MIN_SEC = 15;
const MAX_SEC = 600;

export function Setup({ god }: { god: GameGod }) {
  const { game } = god;
  const s = game.settings;
  const patch = (p: Partial<Settings>) => god.send('changeSettings', { patch: p });
  const roles = (list: RoleId[]) => patch({ roleList: [...list].sort(byFixedOrder) });
  const players = game.players.length;
  const mafia = s.roleList.filter((r) => sideOf(r) === 'mafia').length;

  const count = (id: RoleId) => s.roleList.filter((r) => r === id).length;
  const special = (id: RoleId) => (
    <button
      className="role"
      type="button"
      key={id}
      data-role={id}
      aria-pressed={count(id) > 0}
      onClick={() => roles(count(id) ? s.roleList.filter((r) => r !== id) : [...s.roleList, id])}
    >
      {roleName(id)}
    </button>
  );
  const removeOne = (id: RoleId) => {
    const i = s.roleList.indexOf(id);
    roles(s.roleList.filter((_, x) => x !== i));
  };

  const group = (side: 'mafia' | 'citizen') => {
    const ids = FIXED_ROLE_ORDER.filter((id) => sideOf(id) === side);
    return (
      <section className={`setting roles roles--${side}`}>
        <h2 className="setting__label">{t(`god.setup.${side}`)}</h2>
        <div className="roles__grid">{ids.filter(isSpecial).map(special)}</div>
        {side === 'mafia' ? (
          <div className="stepper" data-role="simpleMafia">
            <Round label="−" step="-1" disabled={count('simpleMafia') === 0} onClick={() => removeOne('simpleMafia')} />
            <span>{t('god.setup.roleCount', { role: roleName('simpleMafia'), n: count('simpleMafia') })}</span>
            <Round label="+" step="+1" onClick={() => roles([...s.roleList, 'simpleMafia'])} />
          </div>
        ) : (
          <p className="stepper stepper--fixed">
            {t('god.setup.roleCount', { role: roleName('simpleCitizen'), n: Math.max(0, players - s.roleList.length) + count('simpleCitizen') })}
          </p>
        )}
      </section>
    );
  };

  return (
    <>
      <div className="summary">
        <strong>
          <Parts parts={t('god.setup.count', { players, mafia, citizens: players - mafia })} />
        </strong>
        <span>{t('god.setup.suggest', { n: suggestedMafia(players) })}</span>
      </div>
      {group('mafia')}
      {group('citizen')}
      <Choice
        label="god.setup.dealing"
        value={s.dealing}
        options={[
          ['auto', 'god.setup.dealAuto'],
          ['manual', 'god.setup.dealManual'],
        ]}
        onPick={(dealing) => patch({ dealing })}
      />
      <Choice
        label="god.setup.firstNight"
        value={s.firstNight}
        options={[
          ['intro', 'god.setup.firstIntro'],
          ['full', 'god.setup.firstFull'],
          ['introDay', 'god.setup.firstIntroDay'],
        ]}
        onPick={(firstNight) => patch({ firstNight })}
      />
      <Section label="god.setup.times">
        {TIMERS.map((kind) => {
          const sec = s.timersSec[kind];
          const set = (next: number) => patch({ timersSec: { ...s.timersSec, [kind]: Math.min(MAX_SEC, Math.max(MIN_SEC, next)) } });
          return (
            <div className="stepper" key={kind} data-timer={kind}>
              <span className="stepper__name">{t(`god.setup.${kind}`)}</span>
              <Round label="−" step="-15" disabled={sec <= MIN_SEC} onClick={() => set(sec - STEP_SEC)} />
              <span className="stepper__value">{t('god.setup.seconds', { n: sec })}</span>
              <Round label="+" step="+15" disabled={sec >= MAX_SEC} onClick={() => set(sec + STEP_SEC)} />
            </div>
          );
        })}
      </Section>
      <Choice
        label="god.setup.vote"
        value={s.accusationVisibility}
        options={[
          ['open', 'god.setup.voteOpen'],
          ['closed', 'god.setup.voteClosed'],
        ]}
        onPick={(accusationVisibility) => patch({ accusationVisibility })}
      />
      <Section label="god.setup.cards">
        <div className="roles__grid">
          {CARDS.map((id) => (
            <button
              className="role"
              type="button"
              key={id}
              data-card={id}
              aria-pressed={s.cards.includes(id)}
              onClick={() => patch({ cards: CARDS.filter((c) => (c === id ? !s.cards.includes(c) : s.cards.includes(c))) })}
            >
              {cardName(id)}
            </button>
          ))}
        </div>
      </Section>
      <button className="switch" type="button" role="switch" aria-checked={s.fastMode} onClick={() => patch({ fastMode: !s.fastMode })}>
        <span>{t('god.setup.fast')}</span>
        <span className="switch__state">{t(s.fastMode ? 'common.on' : 'common.off')}</span>
      </button>
      <p className="hint">{t('god.setup.fastHint')}</p>
    </>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="setting">
      <h2 className="setting__label">{t(label)}</h2>
      {children}
    </section>
  );
}

function Round({ label, step, disabled, onClick }: { label: string; step: string; disabled?: boolean; onClick(): void }) {
  return (
    <button className="round" type="button" data-step={step} disabled={disabled} onClick={onClick} aria-label={toFaDigits(step)}>
      {label}
    </button>
  );
}

function Choice<T extends string>(props: { label: string; value: T; options: [T, string][]; onPick(value: T): void }) {
  return (
    <Section label={props.label}>
      <div className="segments">
        {props.options.map(([value, key]) => (
          <button
            className="segment"
            type="button"
            key={value}
            data-value={value}
            aria-pressed={props.value === value}
            onClick={() => props.value !== value && props.onPick(value)}
          >
            {t(key)}
          </button>
        ))}
      </div>
    </Section>
  );
}
