import { useState } from 'react';
import type { UnpairedStatus } from '../../protocol/frames.ts';
import { fromFaDigits, toFaDigits } from '../shared/format.ts';
import { ConnDot } from '../shared/ConnDot.tsx';
import { t } from '../shared/i18n.ts';
import type { Connection } from '../shared/net/index.ts';
import type { ScreenProps } from '../shared/Shell.tsx';

/** A `#pair=<6 digits>` link pairs at once, and the code leaves the address bar. */
export function pairFromHash(conn: Connection): void {
  const m = /^#pair=(\d{6})$/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  conn.pair(m[1]);
}

export function GodUnpaired({ view, snapshot, conn }: ScreenProps) {
  const status = (view as { status: UnpairedStatus }).status;
  const [code, setCode] = useState('');
  const locked = status === 'locked';
  return (
    <>
      <header className="topbar">
        <h1 className="title">{t('pair.title')}</h1>
        <ConnDot status={snapshot.status} />
      </header>
      <p className="status" data-status-kind={status}>
        {t(`unpaired.${status}`)}
      </p>
      <form
        className="card pair-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length === 6) conn.pair(code);
        }}
      >
        <label className="pair-form__label" htmlFor="pair-code">
          {t('pair.codeLabel')}
        </label>
        <input
          id="pair-code"
          className="field"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder={t('pair.codePlaceholder')}
          value={toFaDigits(code)}
          disabled={locked}
          onChange={(e) => setCode(fromFaDigits(e.target.value).replace(/\D/g, '').slice(0, 6))}
        />
        <button className="btn btn--god btn--primary" type="submit" disabled={code.length !== 6 || locked}>
          {t('pair.submit')}
        </button>
      </form>
      <section className="card pair-ask">
        <p>{t('pair.askTitle')}</p>
        <button className="btn btn--god" type="button" disabled={status === 'pending'} onClick={() => conn.requestPair()}>
          {t('pair.ask')}
        </button>
      </section>
    </>
  );
}
