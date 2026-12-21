// A new game, theme first (UX13): three previews in each theme's own tokens. A and C are not built yet.
import { useState } from 'react';
import { t } from '../shared/i18n.ts';
import { History } from './History.tsx';
import { THEMES, isBuilt } from './themes.ts';
import type { ThemeId } from './types.ts';
import type { God } from './useGod.ts';

export function Create({ god }: { god: God }) {
  const [picked, setPicked] = useState<ThemeId | null>(null);
  const last = god.view.lastTheme;
  const theme = picked ?? (isBuilt(last) ? last : 'b');
  return (
    <>
      <div className="god-scroll" data-screen="create">
        <h2 className="heading">{t('god.create.title')}</h2>
        <p className="hint">{t('god.create.hint')}</p>
        <div className="themes">
          {THEMES.map((id) => (
            <button
              className="theme-card"
              type="button"
              key={id}
              data-theme-choice={id}
              aria-pressed={theme === id}
              disabled={!isBuilt(id)}
              onClick={() => setPicked(id)}
            >
              <span className="theme-card__preview" data-theme={id} aria-hidden="true">
                <span className="theme-card__frame">
                  <Star />
                </span>
                <span className="theme-card__dots">
                  <i />
                  <i />
                  <i />
                </span>
              </span>
              <span className="theme-card__name">{t(`theme.${id}`)}</span>
              {!isBuilt(id) && <span className="theme-card__soon">{t('theme.comingSoon')}</span>}
            </button>
          ))}
        </div>
        <History entries={god.view.history ?? []} />
      </div>
      <div className="god-actions">
        <button className="btn btn--primary" type="button" data-action="create" onClick={() => god.send('createGame', { theme })}>
          {t('god.create.go')}
        </button>
      </div>
    </>
  );
}

export function Star() {
  return (
    <svg className="star" viewBox="0 0 120 120" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="4">
        <rect x="30" y="30" width="60" height="60" />
        <rect x="30" y="30" width="60" height="60" transform="rotate(45 60 60)" />
        <circle cx="60" cy="60" r="14" />
      </g>
    </svg>
  );
}
