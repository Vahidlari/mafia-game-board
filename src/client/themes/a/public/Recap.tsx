// The laptop's recap (S17 decision 4) in theme A: one page of two columns, turned from the laptop.
import type { PublicView } from '../../../../views/types.ts';
import type { RecapPages } from '../../../public/useRecapPages.ts';
import { TvRecap } from '../../recap/Screens.tsx';

export function Recap({ view, recap }: { view: PublicView; recap: RecapPages }) {
  return <TvRecap view={view} layout="a" className="a-screen a-tv a-recap" pages={recap.pages} page={recap.page} finale={recap.finale} />;
}
