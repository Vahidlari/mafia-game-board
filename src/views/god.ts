// God's view: the full game, the saved profiles, claims, pairing requests, connections, the undo target and the
// recent log (architecture "Audience filtering": God's consoles receive everything); after the end the recap, and with
// no game open the finished games (S17).
import type { Game } from '../engine/index.ts';
import { godRecap } from './recap.ts';
import { stepAt } from './step.ts';
import type { GodView, HistoryView, ViewCtx } from './types.ts';

export const LOG_SIZE = 30;
/** How many finished games God's history lists (S17 decision 8). */
export const HISTORY_SIZE = 50;

/** A history entry, field by field. */
const historyEntry = (h: HistoryView): HistoryView => ({
  gameId: h.gameId,
  endedAt: h.endedAt,
  theme: h.theme,
  winner: h.winner,
  players: h.players.map((p) => ({ name: p.name, avatar: p.avatar, seat: p.seat, alive: p.alive, role: p.role })),
});

export function godView(game: Game | null, ctx: ViewCtx): GodView {
  const view: GodView = {
    kind: 'game',
    audience: 'god',
    step: stepAt(game),
    game,
    profiles: ctx.profiles.map((p) => {
      const games = ctx.gamesByProfile?.[p.profileId];
      return games ? { profileId: p.profileId, name: p.name, avatar: p.avatar, games } : { profileId: p.profileId, name: p.name, avatar: p.avatar };
    }),
    claimed: game ? game.players.filter((p) => ctx.claimed.has(p.id)).map((p) => p.id) : [],
    lastTheme: ctx.lastTheme,
    pairRequests: ctx.pairRequests.map((r) => ({ requestId: r.requestId, since: r.since })),
    connected: { god: ctx.connected.god, player: ctx.connected.player, public: ctx.connected.public },
    undo: ctx.undoable ? { commandId: ctx.undoable.commandId, type: ctx.undoable.type } : null,
    log: ctx.log.slice(-LOG_SIZE),
    address: ctx.address,
  };
  // S17: the full recap after the end; the history on the create screen, with no game open.
  if (game?.ended && ctx.recap) view.recap = godRecap(ctx.recap);
  if (!game && ctx.history) view.history = ctx.history.slice(0, HISTORY_SIZE).map(historyEntry);
  return view;
}
