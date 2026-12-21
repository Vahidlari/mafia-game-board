// The day on the laptop (S14): the stage, the speaker in the arched ring, the challenge, the queue, the vote, the
// outcome, the lottery, the published card and the table. Only what God published.
import type { PublicView, RosterEntry } from '../../../../views/types.ts';
import { ConnDot } from '../../../shared/ConnDot.tsx';
import { roleName } from '../../../shared/content.ts';
import { toFaDigits } from '../../../shared/format.ts';
import { Text, t } from '../../../shared/i18n.ts';
import { Name } from '../../../shared/Name.tsx';
import type { Status } from '../../../shared/net/index.ts';
import { phaseTitle } from '../../../shared/phaseTitle.ts';
import { Avatar } from '../../../shared/ui/Avatar.tsx';
import { Ring } from '../Ring.tsx';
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
  // The ring: the speaking round always; in defense and elsewhere only while a timer of that stage runs.
  const withRing = stage === 'speaking' || (stage === 'defense' && view.timer?.kind === 'defense');
  // The highlight marks the player the running timer belongs to; a paused timer or no timer marks nobody.
  const running = view.timer && view.timer.endsAt !== undefined && view.timer.pausedRemainingMs === undefined;
  const speakingId = running ? view.timer?.playerId : undefined;
  const queue = (day?.queue ?? []).map((id) => person(roster, id)).filter((p): p is RosterEntry => !!p);
  const shown = queue.length > QUEUE_ROWS + 1 ? queue.slice(0, QUEUE_ROWS) : queue;
  const hidden = queue.length - shown.length;
  return (
    <div className="b-screen b-tv b-day" data-screen="board" data-stage={stage}>
      <header className="topbar">
        <h1 className="title">{phaseTitle(view)}</h1>
        <ConnDot status={status} />
      </header>
      <p className="b-day__stage" data-stage-line>
        {t(`public.stage.${stage}`)}
        <span className="b-day__dot" aria-hidden="true" />
        {t('public.alive', { n: alive })}
      </p>
      <div className="b-day__body" data-sides={challenged || queue.length > 0 ? '' : undefined}>
        <aside className="b-day__side b-day__side--start">
          {challenged && waiting && (
            <section className="b-panel b-challenge" data-challenge-panel>
              <h2 className="b-panel__title">{t('public.challenge.title')}</h2>
              <p>
                <Text k="public.challenge.during" params={{ name: <Name>{waiting.name}</Name> }} />
              </p>
            </section>
          )}
          {/* S22: with no turn waiting the challenge is a single pill, not an empty box. */}
          {challenged && !waiting && (
            <p className="b-vote" data-challenge-panel style={{ inlineSize: 'fit-content', marginInline: 'auto' }}>
              {t('public.challenge.title')}
            </p>
          )}
        </aside>
        <div className="b-day__main">
          {withRing && (
            <Ring
              timer={view.timer}
              offsetMs={offsetMs}
              size="tv"
              label={view.timer ? t(`public.timer.${view.timer.kind}`) : undefined}
              who={owner ? { name: owner.name, seat: owner.seat } : speaker && !view.timer ? { name: speaker.name, seat: speaker.seat } : undefined}
              idle={t('public.day.idle')}
            />
          )}
          <VoteBanner view={view} />
          {day?.vote && <Tally view={view} roster={roster} />}
          <Outcome view={view} roster={roster} />
          {(stage === 'lottery' || stage === 'over') && <Lottery view={view} roster={roster} />}
          {view.card && <PublishedCard card={view.card} />}
        </div>
        <aside className="b-day__side b-day__side--end">
          {queue.length > 0 && (
            <section className="b-panel b-queue" data-queue>
              <h2 className="b-panel__title">{t('public.queue')}</h2>
              <ol>
                {shown.map((p) => (
                  <li key={p.id}>
                    <Avatar name={p.name} avatar={p.avatar} />
                    <Name>{p.name}</Name>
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
      <ol className="b-strip b-day__roster">
        {roster.map((p) => (
          <li key={p.id} data-player={p.id} data-seat={p.seat ?? ''} data-alive={p.alive ? 'yes' : 'no'} data-speaking={speakingId !== undefined && p.id === speakingId ? '' : undefined}>
            <Avatar name={p.name} avatar={p.avatar} />
            <Name>{p.name}</Name>
            <span className="b-seat__n">{p.seat !== null && toFaDigits(p.seat)}</span>
            {p.publicRole && <span className="b-tag">{roleName(p.publicRole)}</span>}
            {!p.alive && <span className="b-tag b-tag--out b-tag--over">{t('player.roster.out')}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
