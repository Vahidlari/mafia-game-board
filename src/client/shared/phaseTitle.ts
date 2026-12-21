// The phase title of a phone or the laptop, from the day and night numbers only (S19 decision 2, S14 decision 7).
import { t } from './i18n.ts';

type Numbered = { phase: string; dayNumber?: number; nightNumber?: number; ended?: unknown };

/** The day, morning, night or introduction-night title (strings from fa.json); null where a phase has none. */
export function phaseTitle(view: Numbered): string | null {
  if (view.ended) return t('phase.ended');
  switch (view.phase) {
    case 'dealt':
      return t('phase.dealt');
    case 'morning':
      return view.dayNumber === undefined ? t('phase.morning') : t('phase.morningOf', { n: view.dayNumber });
    case 'day':
      return t('phase.day', { n: view.dayNumber ?? 1 });
    case 'night':
      return view.nightNumber === 0 ? t('phase.introNight') : view.nightNumber === undefined ? null : t('phase.night', { n: view.nightNumber });
    default:
      return null;
  }
}
