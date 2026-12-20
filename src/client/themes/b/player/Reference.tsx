// The guide: your own role in full, all 14 roles and the game words. Public rule text, apart from which role is
// yours, and you open it on purpose.
import { glossary, roleCard, roleExample, roleReference } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import { ROLE_ORDER, ROLE_SIDE, type RoleId } from '../../../shared/roles.ts';
import { Emblem } from '../../../shared/ui/Emblem.tsx';

export function Reference({ role, onBack }: { role: RoleId | undefined; onBack(): void }) {
  return (
    <div className="b-screen" data-screen="reference">
      <header className="topbar">
        <h1 className="title">{t('player.ref.title')}</h1>
        <button type="button" className="btn" data-action="back" onClick={onBack}>
          {t('player.ref.back')}
        </button>
      </header>
      {role && (
        <section className="b-own" data-own-role data-side={ROLE_SIDE[role]}>
          <Emblem id={role} />
          <span className="b-side">{t(`side.${ROLE_SIDE[role]}`)}</span>
          <p className="b-own__lead">{roleCard(role)}</p>
          <h2 className="b-heading">{t('player.ref.limits')}</h2>
          <ul>
            {roleReference(role).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h2 className="b-heading">{t('player.ref.example')}</h2>
          <p>{roleExample(role)}</p>
        </section>
      )}
      <section>
        <h2 className="b-heading">{t('player.ref.roles')}</h2>
        <ul className="b-roles">
          {ROLE_ORDER.map((id) => (
            <li key={id} data-ref-role={id} data-side={ROLE_SIDE[id]}>
              <Emblem id={id} />
              <span className="b-side">{t(`side.${ROLE_SIDE[id]}`)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="b-heading">{t('player.ref.glossary')}</h2>
        <dl className="b-words">
          {glossary().map((w) => (
            <div key={w.id} className="card" data-ref-term={w.id}>
              <dt>{w.term}</dt>
              <dd>{w.definition}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
