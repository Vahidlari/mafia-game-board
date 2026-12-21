// The laptop's recap pages (S17 decision 4): a column holds a round's header and up to `perColumn` lines; a longer
// round continues in the next column, marked continued. Two columns a page; the earlier one sits on the right (RTL).
import type { RoundRows } from './rows.ts';

export type RecapColumn = { id: string; head: RoundRows['head']; cont: boolean; rows: RoundRows['rows'] };
export type RecapPage = RecapColumn[];

export const COLUMNS_PER_PAGE = 2;

export function recapPages(rounds: readonly RoundRows[], perColumn = 6): RecapPage[] {
  const columns: RecapColumn[] = [];
  for (const round of rounds) {
    for (let i = 0; i < round.rows.length || i === 0; i += perColumn) {
      columns.push({ id: round.id, head: round.head, cont: i > 0, rows: round.rows.slice(i, i + perColumn) });
    }
  }
  const pages: RecapPage[] = [];
  for (let i = 0; i < columns.length; i += COLUMNS_PER_PAGE) pages.push(columns.slice(i, i + COLUMNS_PER_PAGE));
  return pages;
}
