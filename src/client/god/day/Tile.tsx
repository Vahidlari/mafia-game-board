// One living player's tile by day: avatar, seat, name, a public role tag, the icons (spoke, challenge taken,
// silenced) and the challenge icon, which stays tappable when greyed and then says why (decision 4).
import type { DayTile } from '../../../engine/index.ts';
import { roleName } from '../../shared/content.ts';
import { t } from '../../shared/i18n.ts';
import type { Game } from '../types.ts';
import { Icon, Who } from './bits.tsx';

const DISABLED_KEYS = ['speakerGranted', 'challengeTaken', 'silencedToday', 'isSpeaker'];
/** The Persian reason of a greyed icon; a stage without a speaker says the stage is wrong. */
export const disabledText = (key: string): string => t(DISABLED_KEYS.includes(key) ? `disabled.${key}` : `refusal.${key}`);

export function Tile({ game, tile, speaking, onChallenge }: { game: Game; tile: DayTile; speaking: boolean; onChallenge(tile: DayTile): void }) {
  const role = game.publicRoles[tile.playerId];
  const { disabled, chips } = tile.challenge;
  return (
    <li className="day-tile" data-day-tile={tile.playerId} data-speaking={speaking ? '' : undefined} data-silenced={tile.silenced ? '' : undefined}>
      <Who game={game} id={tile.playerId} />
      {role && <span className="day-tile__role">{roleName(role)}</span>}
      <span className="day-tile__icons">
        {tile.spoke && (
          <span data-icon="spoke" title={t('god.day.spoke')} aria-label={t('god.day.spoke')}>
            <Icon name="spoke" />
          </span>
        )}
        {tile.challengeUsed && (
          <span data-icon="took" title={t('god.day.took')} aria-label={t('god.day.took')}>
            <Icon name="took" />
          </span>
        )}
        {tile.silenced && (
          <span data-icon="silenced" title={t('god.day.silenced')} aria-label={t('god.day.silenced')}>
            <Icon name="silenced" />
          </span>
        )}
      </span>
      <button
        className="day-challenge"
        type="button"
        data-challenge={tile.playerId}
        aria-disabled={disabled ? 'true' : undefined}
        data-reason={disabled?.key}
        data-amber={chips.length ? '' : undefined}
        aria-label={t('god.day.challenge')}
        onClick={() => onChallenge(tile)}
      >
        <Icon name="timer" />
      </button>
      {tile.chips.map((c) => (
        <span className="day-tile__chip" key={c.key} data-chip={c.key} data-tone={c.tone}>
          {t(`chip.${c.key}`)}
        </span>
      ))}
    </li>
  );
}
