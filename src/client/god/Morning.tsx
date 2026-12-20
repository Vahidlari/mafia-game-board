// The morning (F3): the items in order, one tap each, with the line to read aloud; then the start seats. An
// Insomnia night has no items and goes straight to the seats. No role is named here (UX6).
import type { ReactNode } from 'react';
import { morningItems, type MorningEntry } from '../../engine/index.ts';
import { t } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import { NarrationLine } from './NarrationLine.tsx';
import { StartSeat } from './StartSeat.tsx';
import type { GameGod } from './useGod.ts';

const eventOf = ({ item, players }: MorningEntry): string => {
  if (item === 'end') return 'morning';
  if (item !== 'dead') return item;
  return players?.length === 0 ? 'deaths.none' : players?.length === 1 ? 'deaths.one' : 'deaths.many';
};

export function Morning({ god, toast }: { god: GameGod; toast: ReactNode }) {
  const { game } = god;
  const items = morningItems(game);
  const done = game.published.morning.length;
  const next = items[done];
  const names = (entry: MorningEntry) => (entry.players ?? []).map((id) => game.players.find((p) => p.id === id)?.name as string);
  return (
    <>
      <div className="god-scroll" data-screen="morning">
        <h2 className="heading">{t('god.morning.title')}</h2>
        {game.night?.insomnia && <NarrationLine game={game} event="insomniaNight" />}
        <ol className="morning-rows">
          {items.map((entry, i) => {
            const state = i < done ? 'done' : i === done ? 'now' : 'later';
            return (
              <li key={entry.item} className="morning-row" data-row={entry.item} data-state={state}>
                <p className="morning-row__head">
                  <strong>{t(`god.morning.${entry.item}`)}</strong>
                  {state === 'done' && <span>{t('god.morning.published')}</span>}
                </p>
                {state !== 'later' && (
                  <>
                    {!!entry.players?.length && (
                      <p className="morning-row__names">
                        {names(entry).map((name, j) => (
                          <Name key={j}>{name}</Name>
                        ))}
                      </p>
                    )}
                    <NarrationLine game={game} event={eventOf(entry)} names={names(entry)} className="morning-row__line" />
                  </>
                )}
              </li>
            );
          })}
        </ol>
        {!next && <StartSeat god={god} />}
      </div>
      <div className="god-actions">
        {toast}
        {next && (
          <button className="btn btn--primary" type="button" data-action="publish" onClick={() => god.send('publishMorningItem', { item: next.item })}>
            {t('god.morning.publish')}
          </button>
        )}
      </div>
    </>
  );
}
