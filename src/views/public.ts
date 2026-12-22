// The public screen's view (architecture "Audience filtering"): public play state and only what God published.
// At night only the night number (decision 5; `n` and S19's `nightNumber`). With no game, or in the lobby, the join address and QR.
import { defenseOrder, livingFromStart, playerById, silencedToday, todaysDraw, type Game } from '../engine/index.ts';
import { fullRecap, roomRecap } from './recap.ts';
import { phaseNumbers, publishedMorning, roster, timerView } from './shared.ts';
import type { PublicView, ViewCtx } from './types.ts';

/** Who has yet to speak (or defend); today's silenced leave the queue once "silenced" is published (decision 6). */
function queue(game: Game): string[] {
  const day = game.day;
  if (!day) return [];
  if (day.stage === 'speaking') {
    const silencedPublished = game.published.morning.includes('silenced');
    return livingFromStart(game).filter((id) => {
      if (day.spoke.includes(id)) return false;
      const p = playerById(game, id);
      return !(silencedPublished && p && silencedToday(game, p));
    });
  }
  if (day.stage === 'defense') return defenseOrder(game).filter((id) => !day.defended.includes(id));
  return [];
}

function dayView(game: Game): PublicView['day'] {
  const day = game.day;
  if (!day) return undefined;
  const view: NonNullable<PublicView['day']> = { n: day.n, stage: day.stage, queue: queue(game) };
  if (day.speaker) view.speaker = day.speaker;
  if (game.timer?.kind === 'challenge') {
    view.challenged = game.timer.playerId;
    // S22: the player whose long turn waits in the challenge; none when the challenge runs alone.
    if (game.timer.resumes?.kind === 'long') view.waiting = game.timer.resumes.playerId;
  }
  if (day.vote && !day.vote.applied) {
    view.vote = { kind: day.vote.kind, visibility: day.vote.visibility, accused: day.vote.accused.slice() };
  }
  return view;
}

export function publicView(game: Game | null, ctx: ViewCtx): PublicView {
  if (!game) {
    return { kind: 'game', audience: 'public', theme: ctx.lastTheme, phase: 'none', address: ctx.address, joinQrSvg: ctx.joinQrSvg };
  }
  const numbers = phaseNumbers(game);
  if (game.phase === 'night' && !game.ended) {
    const night: PublicView = { kind: 'game', audience: 'public', theme: game.theme, phase: 'night', n: game.night?.n ?? 0 };
    if (numbers.nightNumber !== undefined) night.nightNumber = numbers.nightNumber;
    return night;
  }
  const view: PublicView = { kind: 'game', audience: 'public', theme: game.theme, phase: game.phase, roster: roster(game) };
  if (numbers.dayNumber !== undefined) view.dayNumber = numbers.dayNumber;
  if (numbers.nightNumber !== undefined) view.nightNumber = numbers.nightNumber;
  if (game.phase === 'lobby') {
    view.address = ctx.address;
    view.joinQrSvg = ctx.joinQrSvg;
  }
  if (game.phase === 'morning' && game.night) view.n = game.night.n;
  if (game.phase === 'day' && game.day) {
    view.n = game.day.n;
    view.day = dayView(game);
    if (game.timer) view.timer = timerView(game.timer);
    const { tally, outcome, lottery } = game.published;
    if (tally) view.tally = { ...tally };
    if (outcome) view.outcome = structuredOutcome(outcome);
    if (lottery) view.lottery = { tied: [...lottery.tied], picks: lottery.picks.map((p) => ({ playerId: p.playerId, card: p.card, red: p.red })) };
  }
  // S20: the engine keeps `published.card` for the whole game; the room sees it only on the day it was published.
  if (game.phase === 'day' && todaysDraw(game)?.published && game.published.card) {
    view.card = game.published.card;
  }
  const morning = publishedMorning(game);
  if (morning.length) view.morning = morning;
  if (game.ended) {
    view.ended = { winner: game.ended.winner };
    // S17: the timeline, after the end only, without the Dizziness pick until God reveals everything (S23).
    if (ctx.recap) view.recap = game.ended.revealed ? fullRecap(ctx.recap) : roomRecap(ctx.recap);
  }
  return view;
}

/** A vote or Mayor outcome, copied field by field. */
function structuredOutcome(o: NonNullable<Game['published']['outcome']>): NonNullable<PublicView['outcome']> {
  switch (o.kind) {
    case 'defense':
    case 'tie':
      return { kind: o.kind, players: [...o.players] };
    case 'eliminated':
    case 'stays':
    case 'mayorEliminated':
      return { kind: o.kind, playerId: o.playerId };
    case 'nobody':
    case 'mayorCancel':
      return { kind: o.kind };
  }
}
