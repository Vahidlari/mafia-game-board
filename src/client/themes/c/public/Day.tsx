// The day on the laptop: the speaker's case file with the fuse, the challenge, the queue, the vote, the outcome, the
// lottery, the published card and the polaroid table. Only what God published.
import type { PublicView, RosterEntry } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { roleName } from '../../../shared/content.ts';
import { toFaDigits } from '../../../shared/format.ts';
import { Text, t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { phaseTitle } from '../../../shared/phaseTitle.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { Fuse } from '../Fuse.tsx';
import { Polaroid } from '../Polaroid.tsx';
import { Lottery } from './Lottery.tsx';
import { Outcome } from './Outcome.tsx';
import { PublishedCard } from './PublishedCard.tsx';
import { Tally, VoteBanner } from './Vote.tsx';

type Props = { view: PublicView; status: Status; offsetMs: number };

const person = (roster: RosterEntry[], id: string | undefined) => roster.find((p) => p.id === id);

/**
 * S22: the queue never sets the stage's height. Before the first speaker it lists every living player, which pushed
 * the roster off the 720 px laptop screen; past QUEUE_ROWS + 1 names it shows QUEUE_ROWS and a «+n» line.
 */
const QUEUE_ROWS = 6;

export function Day({ view, status, offsetMs }: Props) {
  const roster = view.roster ?? [];
  const day = view.day;
  const stage = day?.stage ?? 'speaking';
  const alive = roster.filter((p) => p.alive).length;
  const owner = person(roster, view.timer?.playerId);
  const speaker = person(roster, day?.speaker);
  const challenged = person(roster, day?.challenged);
  // S22: the player whose long turn waits in the challenge; none when the challenge runs alone.
  const waiting = person(roster, day?.waiting);
  const withRing = stage === 'speaking' || (stage === 'defense' && view.timer?.kind === 'defense');
  // S14: only the owner of a running timer is lit; a paused or absent timer lights nobody.
  const running = view.timer && view.timer.endsAt !== undefined && view.timer.pausedRemainingMs === undefined;
  const speakingId = running ? view.timer?.playerId : undefined;
  const outcome = view.outcome;
  const outcomeIds = outcome ? ('players' in outcome ? outcome.players : 'playerId' in outcome ? [outcome.playerId] : []) : [];
  const allQueued = (day?.queue ?? []).map((id) => person(roster, id)).filter((p): p is RosterEntry => !!p);
  // The queue is left out when it only repeats the outcome's headline.
  const queue = allQueued.length > 0 && allQueued.every((p) => outcomeIds.includes(p.id)) ? [] : allQueued;
  const shown = queue.length > QUEUE_ROWS + 1 ? queue.slice(0, QUEUE_ROWS) : queue;
  const hidden = queue.length - shown.length;
  const who = owner ?? (speaker && !view.timer ? speaker : undefined);
  // The challenge is the challenge pill, plus the "during turn" line only when a turn waits (S22).
  const note = challenged ? (
    <div className="c-chal" data-challenge-panel>
      <span className="c-chal__pill">{t('public.challenge.title')}</span>
      {waiting && (
        <span className="c-chal__during">
          <Text k="public.challenge.during" params={{ name: <Name>{waiting.name}</Name> }} />
        </span>
      )}
    </div>
  ) : undefined;
  return (
    <div className="c-screen c-tv c-day" data-screen="board" data-layout="c" data-stage={stage}>
      <header className="topbar">
        <h1 className="title" data-phase-title>
          {phaseTitle(view)}
        </h1>
        <p className="c-day__stage" data-stage-line>
          {t(`public.stage.${stage}`)}
          <span className="c-day__dot" aria-hidden="true" />
          {t('public.alive', { n: alive })}
        </p>
        <ConnDot status={status} />
      </header>
      <div className="c-day__body" data-sides={queue.length > 0 ? '' : undefined}>
        <div className="c-day__main">
          {withRing && (
            <section className="c-file">
              <Fuse
                timer={view.timer}
                offsetMs={offsetMs}
                size="tv"
                label={view.timer ? t(`public.timer.${view.timer.kind}`) : undefined}
                who={who ? { name: who.name, seat: who.seat, avatar: who.avatar } : undefined}
                idle={t('public.day.idle')}
                note={note}
              />
            </section>
          )}
          {!withRing && note}
          <VoteBanner view={view} />
          {day?.vote && <Tally view={view} roster={roster} />}
          {!view.lottery?.picks.length && <Outcome view={view} roster={roster} />}
          {(stage === 'lottery' || stage === 'over') && <Lottery view={view} roster={roster} />}
          {view.card && <PublishedCard card={view.card} />}
        </div>
        <aside className="c-day__side">
          {queue.length > 0 && (
            <section className="c-queue" data-queue>
              <h2 className="c-panel__title">{t('public.queue')}</h2>
              <ol>
                {shown.map((p) => (
                  <li key={p.id}>
                    <Avatar name={p.name} avatar={p.avatar} />
                    <Name>{p.name}</Name>
                    {p.seat !== null && <small>{t('player.seat', { n: p.seat })}</small>}
                  </li>
                ))}
                {hidden > 0 && (
                  <li data-queue-more>
                    <bdi dir="ltr">+{toFaDigits(hidden)}</bdi>
                  </li>
                )}
              </ol>
            </section>
          )}
        </aside>
      </div>
      <ol className="c-strip c-day__roster">
        {roster.map((p) => (
          <li key={p.id} data-player={p.id} data-seat={p.seat ?? ''} data-alive={p.alive ? 'yes' : 'no'} data-speaking={speakingId !== undefined && p.id === speakingId ? '' : undefined}>
            <Polaroid p={p} audience="public">{p.publicRole && <span className="c-tag">{roleName(p.publicRole)}</span>}</Polaroid>
          </li>
        ))}
      </ol>
    </div>
  );
}
