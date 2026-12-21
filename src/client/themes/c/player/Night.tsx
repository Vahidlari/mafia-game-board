// At night the phone is dark: only the night's number, dim, and nothing else (S14 decision 2).
import type { PlayerView } from '../../../../views/types.ts';
import { phaseTitle } from '../../../shared/phaseTitle.ts';

export function Night({ view }: { view?: PlayerView }) {
  const title = view ? phaseTitle(view) : null;
  return (
    <div className="c-night" data-screen="night" data-layout="c">
      {title && <p className="c-night__n">{title}</p>}
    </div>
  );
}
