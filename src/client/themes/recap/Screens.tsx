// The recap's two bodies (S17), drawn by each theme through its tokens and `data-layout`: the phone's scrolling page
// with its back button, and the laptop's page of two columns with its page number. Each theme's `Recap.tsx` wraps them.
import type { ReactNode } from 'react';
import type { PlayerView, PublicView } from '../../../views/types.ts';
import { t } from '../../shared/i18n.ts';
import { RecapLine, RecapRounds, roundTitle } from './Line.tsx';
import type { RecapPage } from './pages.ts';
import { recapRounds, type Row } from './rows.ts';

type ThemeId = PlayerView['theme'];

export function PhoneRecap({ view, layout, className, head, onBack }: { view: PlayerView; layout: ThemeId; className: string; head: ReactNode; onBack: () => void }) {
  const rounds = view.recap ? recapRounds(view.recap, view.roster ?? [], 'room') : [];
  return (
    <div className={`recap recap--phone ${className}`} data-screen="recap" data-layout={layout}>
      {head}
      <h2 className="recap-title">{t('recap.title')}</h2>
      <RecapRounds rounds={rounds} className="recap-rounds--phone" />
      <button type="button" className="btn recap-back" data-action="back" onClick={onBack}>
        {t('player.ref.back')}
      </button>
    </div>
  );
}

export function TvRecap({ layout, className, pages, page, finale }: { view: PublicView; layout: ThemeId; className: string; pages: RecapPage[]; page: number; finale: Row | null }) {
  const columns = pages[page] ?? [];
  return (
    <div className={`recap recap--tv ${className}`} data-screen="recap" data-layout={layout}>
      <header className="recap-top">
        <h1 className="recap-title">{t('recap.title')}</h1>
      </header>
      <div className="recap-cols">
        {columns.map((col, i) => (
          <section key={`${col.id}-${i}`} className="recap-col" data-recap-col data-recap-round={col.id} data-cont={col.cont ? '' : undefined}>
            <h2 className="recap-round__head">{roundTitle(col.head, col.cont)}</h2>
            <ol className="recap-round__rows">
              {col.rows.map((row, j) => (
                <RecapLine key={j} row={row} />
              ))}
            </ol>
          </section>
        ))}
      </div>
      {finale && page === pages.length - 1 && (
        <ol className="recap-finale">
          <RecapLine row={finale} />
        </ol>
      )}
      <footer className="recap-foot" data-recap-page data-page={page + 1} data-pages={pages.length}>
        <span>{t('recap.page', { n: page + 1, total: pages.length })}</span>
        <span className="recap-foot__flip">{t('recap.flip')}</span>
      </footer>
    </div>
  );
}
