// At night the phone is dark: only the night's number, dim, and nothing else (S14 decision 2).
import type { PlayerView } from '../../../../views/types.ts';
import { phaseTitle } from '../../../shared/phaseTitle.ts';

export function Night({ view }: { view?: PlayerView }) {
  const title = view ? phaseTitle(view) : null;
  return (
    <div className="a-night" data-screen="night" data-layout="a">
      {title && <p className="a-night__n">{title}</p>}
    </div>
  );
}
