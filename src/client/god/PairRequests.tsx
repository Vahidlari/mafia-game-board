// Another phone asking to be God (UX7).
import type { PairRequest } from '../../protocol/frames.ts';
import { t } from '../shared/i18n.ts';
import type { Connection } from '../shared/net/index.ts';

export function PairRequests({ requests, conn }: { requests: PairRequest[]; conn: Connection }) {
  return requests.map((r) => (
    <section className="card request" key={r.requestId}>
      <p>{t('pair.requestTitle')}</p>
      <div className="request__buttons">
        <button className="btn btn--god btn--allow" type="button" onClick={() => conn.decidePair(r.requestId, true)}>
          {t('pair.allow')}
        </button>
        <button className="btn btn--god btn--reject" type="button" onClick={() => conn.decidePair(r.requestId, false)}>
          {t('pair.reject')}
        </button>
      </div>
    </section>
  ));
}
