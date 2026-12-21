// One recap line (S17): the sentence with player names in `<Name>`, the actor's role after the end, and God's notes.
// Theme-neutral markup; each theme styles `.recap-line` and its parts.
import type { ReactNode } from 'react';
import { roleName } from '../../shared/content.ts';
import { t, Text } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import type { RoundRows, Row, RowParam } from './rows.ts';
import './recap.css';

function param(p: RowParam): ReactNode {
  if ('name' in p) return <Name>{p.name}</Name>;
  if ('names' in p)
    return p.names.map((n, i) => (
      <span key={i}>
        {i > 0 && t('recap.sep')}
        <Name>{n}</Name>
      </span>
    ));
  if ('number' in p) return p.number;
  return p.text;
}

export function RecapLine({ row }: { row: Row }) {
  const params: Record<string, ReactNode> = {};
  for (const [k, v] of Object.entries(row.params)) params[k] = param(v);
  return (
    <li className="recap-line" data-recap-item={row.kind} data-act={row.act} data-recap-void={row.suffix ? '' : undefined}>
      <span className="recap-line__text">
        <Text k={row.key} params={params} />
      </span>
      {row.role && <span className="recap-line__role">{roleName(row.role)}</span>}
      {row.suffix && <span className="recap-line__note">{t(row.suffix)}</span>}
    </li>
  );
}

/** A round's header text: night n, day n or the introduction night; `cont` adds the continued mark. */
export function roundTitle(head: RoundRows['head'], cont = false): string {
  const title = t(head.key, head.params);
  return cont ? `${title} ${t('recap.cont')}` : title;
}

/** Every round in order, as on a phone or God's console (one scrolling list). */
export function RecapRounds({ rounds, className }: { rounds: RoundRows[]; className: string }) {
  return (
    <div className={`recap-rounds ${className}`}>
      {rounds.map((r) => (
        <section key={r.id} className="recap-round" data-recap-round={r.id}>
          <h3 className="recap-round__head">{roundTitle(r.head)}</h3>
          <ol className="recap-round__rows">
            {r.rows.map((row, i) => (
              <RecapLine key={i} row={row} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
