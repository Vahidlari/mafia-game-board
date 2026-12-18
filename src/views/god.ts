// God's view: the full game, the saved profiles, claims, pairing requests, connections, the undo target and the
// recent log (architecture "Audience filtering": God's consoles receive everything).
import type { Game } from '../engine/index.ts';
import { stepAt } from './step.ts';
import type { GodView, ViewCtx } from './types.ts';

export const LOG_SIZE = 30;

export function godView(game: Game | null, ctx: ViewCtx): GodView {
  return {
    kind: 'game',
    audience: 'god',
    step: stepAt(game),
    game,
    profiles: ctx.profiles.map((p) => ({ profileId: p.profileId, name: p.name, avatar: p.avatar })),
    claimed: game ? game.players.filter((p) => ctx.claimed.has(p.id)).map((p) => p.id) : [],
    lastTheme: ctx.lastTheme,
    pairRequests: ctx.pairRequests.map((r) => ({ requestId: r.requestId, since: r.since })),
    connected: { god: ctx.connected.god, player: ctx.connected.player, public: ctx.connected.public },
    undo: ctx.undoable ? { commandId: ctx.undoable.commandId, type: ctx.undoable.type } : null,
    log: ctx.log.slice(-LOG_SIZE),
    address: ctx.address,
  };
}
