import { useEffect, useState, type ReactNode } from 'react';
import type { Entry } from '../../protocol/frames.ts';
import type { Connection } from './net/index.ts';
import { ConnDot } from './ConnDot.tsx';
import { t } from './i18n.ts';
import { armKeepAwake } from './keepawake.ts';
import { useConnection, type Snapshot } from './store.ts';
import { Toast } from './Toast.tsx';
import './base.css';

export type ScreenProps = { view: unknown; snapshot: Snapshot; conn: Connection; tapped: boolean };
export type Screens = Record<string, (props: ScreenProps) => ReactNode>;

type ShellProps = {
  entry: Entry;
  titleKey: string;
  screens: Screens;
  /** Phones stay awake after the first tap; the laptop screen is kept awake by the server. */
  keepAwake: boolean;
  wide?: boolean;
  /** The screens show refusals themselves. */
  quiet?: boolean;
  theme?: string;
  /** Runs once when the connection exists (the God page reads `#pair=` here). */
  onReady?: (conn: Connection) => void;
};

export function Shell({ entry, titleKey, screens, keepAwake, wide, quiet, theme, onReady }: ShellProps) {
  const { conn, snapshot } = useConnection(entry);
  const [tapped, setTapped] = useState(false);
  const title = t(titleKey);
  useEffect(() => {
    document.title = title;
  }, [title]);
  useEffect(() => {
    onReady?.(conn);
  }, []);
  const themed = snapshot.view as { theme?: string; game?: { theme: string } | null; lastTheme?: string } | null;
  const shownTheme = theme ?? themed?.theme ?? themed?.game?.theme ?? themed?.lastTheme ?? 'b';
  useEffect(() => {
    document.documentElement.dataset.theme = shownTheme;
  }, [shownTheme]);
  useEffect(() => {
    if (!keepAwake) return;
    return armKeepAwake(() => setTapped(true));
  }, [keepAwake]);

  const view = snapshot.view as { kind?: string } | null;
  const render = view && typeof view.kind === 'string' ? screens[view.kind] : undefined;
  return (
    <div className={wide ? 'page page--wide' : 'page'} data-status={snapshot.status} data-view={view?.kind}>
      {snapshot.status === 'closed' && <div className="offline-banner">{t('conn.closed')}</div>}
      {view === null ? (
        <div className="topbar">
          <h1 className="title">{t('netcheck.title')}</h1>
          <ConnDot status={snapshot.status} />
        </div>
      ) : render ? (
        render({ view, snapshot, conn, tapped })
      ) : (
        <p className="status">{t('app.unknownView')}</p>
      )}
      {!quiet && <Toast refusal={snapshot.lastRefusal} />}
    </div>
  );
}
