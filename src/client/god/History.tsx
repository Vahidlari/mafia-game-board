// Finished games on the create screen (S17 decision 8): newest first, each with its Solar Hijri date, theme, winners and
// player count; a tap opens its roster with every role.
import { useState } from 'react';
import type { HistoryView } from '../../views/types.ts';
import { roleName } from '../shared/content.ts';
import { toFaDigits } from '../shared/format.ts';
import { t } from '../shared/i18n.ts';
import { Name } from '../shared/Name.tsx';
import { Avatar } from '../shared/ui/Avatar.tsx';
import { jalaliOf } from './jalali.ts';

function dateOf(ms: number): string {
  const j = jalaliOf(ms);
  return t('god.history.date', { day: j.day, month: t(`god.month.${j.month}`), year: j.year });
}

function Entry({ h }: { h: HistoryView }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="history__game" data-history-game={h.gameId}>
      <button type="button" className="history__head" data-action="history-open" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="history__date">{dateOf(h.endedAt)}</span>
        <span className="history__theme">{t(`theme.${h.theme}`)}</span>
        <span className="history__winner">{t(h.winner === 'citizen' ? 'end.citizens' : 'end.mafia')}</span>
        <span className="history__count">{t('god.history.players', { n: h.players.length })}</span>
      </button>
      {open && (
        <ul className="history__roster" data-history-roster>
          {h.players.map((p, i) => (
            <li key={i} className="history__player" data-history-player data-out={p.alive ? undefined : ''}>
              <Avatar name={p.name} avatar={p.avatar} />
              {p.seat !== null && <span className="seat__n">{toFaDigits(p.seat)}</span>}
              <Name>{p.name}</Name>
              {p.role && <span className="history__role">{roleName(p.role)}</span>}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function History({ entries }: { entries: HistoryView[] }) {
  return (
    <section className="history" data-history>
      <h3 className="setting__label">{t('god.history.title')}</h3>
      {entries.length === 0 ? (
        <p className="hint">{t('god.history.empty')}</p>
      ) : (
        <ul className="history__list">
          {entries.map((h) => (
            <Entry key={h.gameId} h={h} />
          ))}
        </ul>
      )}
    </section>
  );
}
