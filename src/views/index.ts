// viewFor(state, audience, ctx): the only way game data reaches a client (A3). Each view is built field by field
// from an allow-list; nothing is copied from the state wholesale.
import type { Game } from '../engine/index.ts';
import { godView } from './god.ts';
import { joinView } from './join.ts';
import { playerView } from './player.ts';
import { publicView } from './public.ts';
import type { View, ViewAudience, ViewCtx } from './types.ts';

export function viewFor(game: Game | null, audience: ViewAudience, ctx: ViewCtx): View {
  switch (audience.kind) {
    case 'god':
      return godView(game, ctx);
    case 'public':
      return publicView(game, ctx);
    case 'player': {
      const p = game && audience.playerId ? game.players.find((x) => x.id === audience.playerId) : undefined;
      return game && p ? playerView(game, p, ctx) : joinView(game, ctx);
    }
  }
}

export { stepAt } from './step.ts';
export { LOG_SIZE } from './god.ts';
export type * from './types.ts';
