// The private resolution (F2): every outcome with its reason; a tap flips a line to its other outcome, then God
// confirms. Lines the engine will not change are not buttons.
import type { ReactNode } from 'react';
import { resolveNight } from '../../../engine/index.ts';
import { toFaDigits } from '../../shared/format.ts';
import { t } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import type { GameGod } from '../useGod.ts';
import { flipOf } from './overrides.ts';

export function Resolution({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const { game } = god;
  const { lines, raw } = resolveNight(game);
  return (
    <>
      <div className="god-scroll" data-screen="resolution">
        <h2 className="heading">{t('god.resolve.title')}</h2>
        <p className="hint">{t(lines.length ? 'god.resolve.hint' : 'god.resolve.empty')}</p>
        <ul className="lines">
          {lines.map((line) => {
            const p = game.players.find((x) => x.id === line.subject);
            const other = flipOf(line.key, line.outcome.key);
            const changed = raw.find((x) => x.key === line.key)?.outcome.key !== line.outcome.key;
            const Row = other ? 'button' : 'div';
            return (
              <li key={line.key}>
                <Row
                  className="line"
                  data-line={line.key}
                  data-outcome={line.outcome.key}
                  data-changed={changed ? '' : undefined}
                  {...(other ? { type: 'button' as const, onClick: () => god.send('overrideOutcome', { line: line.key, outcome: { key: other } }) } : {})}
                >
                  <span className="line__who">
                    <span className="seat__n">{toFaDigits(p?.seat ?? 0)}</span>
                    <Name>{p?.name}</Name>
                  </span>
                  <strong className="line__outcome">{t(`outcome.${line.outcome.key}`)}</strong>
                  <span className="line__why">{t(`line.${line.reason.key}`)}</span>
                  {changed && <span className="line__changed">{t('god.resolve.changed')}</span>}
                </Row>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="god-actions">
        {toast}
        <button className="btn btn--primary" type="button" data-action="confirm-night" onClick={() => god.send('confirmNight')}>
          {t('god.resolve.confirm')}
        </button>
      </div>
    </>
  );
}
