// A joined phone's view (architecture "Audience filtering", S8 decision 11): own seat, role, timer and card; the
// roster; the speaker; this morning's published items; the end; the day and night numbers (S19). At night only the
// theme, the phase and the night number (decision 5, S19 decision 3). After the end the recap (S17).
import { roleOf, type Game, type Player } from '../engine/index.ts';
import { fullRecap, roomRecap } from './recap.ts';
import { ownTimer, phaseNumbers, publishedMorning, roster, visibleAlive } from './shared.ts';
import type { PlayerView, ViewCtx } from './types.ts';

/** R31: dealt roles show once dealt; registered roles once the registration night has ended (decision 5). */
function roleShown(game: Game): boolean {
  if (game.ended) return true;
  if (game.settings.dealing === 'auto') return game.phase !== 'lobby';
  return game.phase === 'morning' || (game.phase === 'day' && !game.day?.intro);
}

export function playerView(game: Game, p: Player, ctx: ViewCtx): PlayerView {
  const numbers = phaseNumbers(game);
  if (game.phase === 'night' && !game.ended) {
    const night: PlayerView = { kind: 'game', audience: 'player', theme: game.theme, phase: 'night' };
    if (numbers.nightNumber !== undefined) night.nightNumber = numbers.nightNumber;
    return night;
  }
  const me: NonNullable<PlayerView['me']> = { id: p.id, name: p.name, avatar: p.avatar, seat: p.seat, alive: visibleAlive(game, p) };
  const own = roleShown(game) ? roleOf(game, p.id) : null;
  if (own) me.ownRole = own;
  const view: PlayerView = { kind: 'game', audience: 'player', theme: game.theme, phase: game.phase, me, roster: roster(game) };
  if (numbers.dayNumber !== undefined) view.dayNumber = numbers.dayNumber;
  if (numbers.nightNumber !== undefined) view.nightNumber = numbers.nightNumber;
  if (game.phase === 'day' && game.day?.speaker) view.speaker = game.day.speaker;
  const timer = ownTimer(game, p.id);
  if (timer) view.timer = timer;
  const draw = game.day ? game.lastMoves.find((m) => m.day === game.day?.n && m.playerId === p.id) : undefined;
  if (draw && game.phase === 'day') view.card = { card: draw.card, published: draw.published };
  const morning = publishedMorning(game);
  if (morning.length) view.morning = morning;
  if (game.ended) {
    view.ended = { winner: game.ended.winner };
    // S17: the timeline, after the end only, without the Dizziness pick until God reveals everything (S23).
    if (ctx.recap) view.recap = game.ended.revealed ? fullRecap(ctx.recap) : roomRecap(ctx.recap);
  }
  return view;
}
