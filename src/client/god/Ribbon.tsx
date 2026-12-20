// The status ribbon: the phase; on night screens also the step and the living count of each side (UX6). The
// sides wait until paper-card registration is complete, as an unregistered player counts as a citizen.
import { registrationIssues, roleOf, sideOf } from '../../engine/index.ts';
import { t } from '../shared/i18n.ts';
import { Parts } from './Parts.tsx';
import type { Game } from './types.ts';

function phaseText(game: Game): string {
  if (game.ended) return t('god.phase.ended');
  switch (game.phase) {
    case 'night':
      return game.night?.n ? t('god.phase.night', { n: game.night.n }) : t('god.phase.intro');
    case 'day':
      return t('god.phase.day', { n: game.day?.n ?? 0 });
    default:
      return t(`god.phase.${game.phase}`);
  }
}

export function Ribbon({ game }: { game: Game }) {
  const night = !game.ended && game.phase === 'night' ? game.night : undefined;
  const living = (side: 'mafia' | 'citizen') =>
    game.players.filter((p) => p.alive && sideOf(roleOf(game, p.id) ?? 'simpleCitizen') === side).length;
  // Past the last step of a later night is the resolution, named instead of a step number.
  const resolving = !!night && night.n > 0 && night.steps.length > 0 && night.cursor >= night.steps.length;
  const step = night ? Math.min(night.cursor + 1, night.steps.length) : 0;
  return (
    <div className="ribbon">
      <div className="ribbon__row">
        <span className="ribbon__phase">{phaseText(game)}</span>
        {game.phase === 'day' && !game.ended && game.day && <span data-stage={game.day.stage}>{t(`god.stage.${game.day.intro ? 'intro' : game.day.stage}`)}</span>}
        {game.phase === 'lobby' && !game.ended && <span>{t('god.ribbon.players', { n: game.players.length })}</span>}
        {night && night.steps.length > 0 && <span>{resolving ? t('god.resolve.title') : t('god.ribbon.step', { i: step, n: night.steps.length })}</span>}
        {night && registrationIssues(game).length === 0 && (
          <span data-sides>
            <Parts parts={t('god.ribbon.sides', { mafia: living('mafia'), citizens: living('citizen') })} />
          </span>
        )}
      </div>
      {night && night.steps.length > 0 && (
        <div className="ribbon__dots" aria-hidden="true">
          {night.steps.map((_, i) => (
            <i key={i} data-state={i < night.cursor ? 'done' : i === night.cursor ? 'now' : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}
