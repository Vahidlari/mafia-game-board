// An unjoined phone's view (UX8): the profiles it may claim. In the lobby (or with no game) every saved profile, a
// claimed one marked; once dealt only this game's players (S8 decision 8).
import type { Game } from '../engine/index.ts';
import type { JoinView, ViewCtx } from './types.ts';

export function joinView(game: Game | null, ctx: ViewCtx): JoinView {
  if (!game) {
    return {
      kind: 'join',
      theme: ctx.lastTheme,
      game: 'none',
      profiles: ctx.profiles.map((p) => ({ profileId: p.profileId, name: p.name, avatar: p.avatar, claimed: false })),
    };
  }
  if (game.phase === 'lobby' && !game.ended) {
    const claimedProfiles = new Set(game.players.filter((p) => ctx.claimed.has(p.id)).map((p) => p.profileId));
    return {
      kind: 'join',
      theme: game.theme,
      game: 'lobby',
      profiles: ctx.profiles.map((p) => ({ profileId: p.profileId, name: p.name, avatar: p.avatar, claimed: claimedProfiles.has(p.profileId) })),
    };
  }
  return {
    kind: 'join',
    theme: game.theme,
    game: 'running',
    profiles: game.players.map((p) => ({ profileId: p.profileId, name: p.name, avatar: p.avatar, claimed: ctx.claimed.has(p.id) })),
  };
}
