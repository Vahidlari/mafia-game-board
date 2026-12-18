import { Text, t } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import type { Game, PlayerId } from './types.ts';

export function ClaimHint({ game, ids, dismiss }: { game: Game; ids: PlayerId[]; dismiss(id: PlayerId): void }) {
  return ids.map((id) => {
    const player = game.players.find((p) => p.id === id);
    if (!player) return null;
    return (
      <section className="card claim" data-claim-hint={id} key={id}>
        <p>
          <Text k="god.claimed" params={{ name: <Name>{player.name}</Name> }} />
        </p>
        <button className="btn claim-ok" type="button" onClick={() => dismiss(id)}>
          {t('common.ok')}
        </button>
      </section>
    );
  });
}
