// The laptop's recap (S17 decision 4): closed until a key or a click on the end scene; then ArrowLeft, Space, Enter or a
// click turns to the next page, ArrowRight to the previous one, and after the last page the end scene returns. Nothing
// turns by itself. It closes and starts over when the recap goes (an undone end).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PublicView } from '../../views/types.ts';
import { recapPages, type RecapPage } from '../themes/recap/pages.ts';
import { recapRounds, type Row } from '../themes/recap/rows.ts';

/** `finale`: the winners' line, shown under the columns of the last page (it spans both). */
export type RecapPages = { open: boolean; page: number; pages: RecapPage[]; finale: Row | null };

const NEXT = new Set(['ArrowLeft', ' ', 'Spacebar', 'Enter']);

export function useRecapPages(view: PublicView): RecapPages {
  const recap = view.ended ? view.recap : undefined;
  const { pages, finale } = useMemo(() => {
    if (!recap) return { pages: [], finale: null };
    const rounds = recapRounds(recap, view.roster ?? [], 'room');
    const last = rounds.at(-1);
    const end = last?.rows.at(-1)?.kind === 'winner' ? (last.rows.at(-1) ?? null) : null;
    const body = end && last ? [...rounds.slice(0, -1), { ...last, rows: last.rows.slice(0, -1) }] : rounds;
    return { pages: recapPages(body), finale: end };
  }, [recap, view.roster]);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const state = useRef({ open, page, count: pages.length });
  state.current = { open, page, count: pages.length };

  useEffect(() => {
    if (!pages.length) {
      setOpen(false);
      setPage(0);
    }
  }, [pages.length]);

  useEffect(() => {
    if (!pages.length) return;
    const next = () => {
      const s = state.current;
      if (!s.open) {
        setPage(0);
        setOpen(true);
      } else if (s.page + 1 >= s.count) {
        setOpen(false);
        setPage(0);
      } else setPage(s.page + 1);
    };
    const onKey = (e: KeyboardEvent) => {
      const s = state.current;
      if (e.key === 'ArrowRight') {
        if (!s.open) next();
        else setPage(Math.max(0, s.page - 1));
        e.preventDefault();
      } else if (NEXT.has(e.key)) {
        next();
        e.preventDefault();
      }
    };
    const onClick = () => next();
    window.addEventListener('keydown', onKey);
    window.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('click', onClick);
    };
  }, [pages.length]);

  return { open: open && pages.length > 0, page: Math.min(page, Math.max(0, pages.length - 1)), pages, finale };
}
