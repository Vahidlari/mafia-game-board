// The arched role card. Its face is put in the page only while it is held, so at rest the page names no role.
import type { KeyboardEvent } from 'react';
import { useCard } from '../../../player/useCard.ts';
import { artUrl } from '../../../shared/art.ts';
import { roleCard } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import { ROLE_SIDE, type RoleId } from '../../../shared/roles.ts';
import { Emblem } from '../../../shared/ui/Emblem.tsx';
import { Star } from '../Star.tsx';

function Back({ text }: { text: string }) {
  const art = artUrl('cardbacks', 'b');
  return (
    <div className="b-card__back">
      {art ? <img className="b-card__art" src={art} alt="" /> : <Star />}
      <p>{text}</p>
    </div>
  );
}

const isHoldKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

export function RoleCard({ role }: { role: RoleId | undefined }) {
  const { held, show, hide } = useCard();
  if (!role) {
    return (
      <div className="b-card b-card--paper" data-role-card>
        <Back text={t('player.card.paper')} />
      </div>
    );
  }
  return (
    <>
      <div
        className="b-card"
        data-role-card
        data-held={held ? '' : undefined}
        role="button"
        tabIndex={0}
        onPointerDown={(e) => e.button === 0 && show()}
        onPointerUp={hide}
        onPointerLeave={hide}
        onPointerCancel={hide}
        onKeyDown={(e) => {
          if (!isHoldKey(e)) return;
          e.preventDefault();
          if (!e.repeat) show();
        }}
        onKeyUp={(e) => isHoldKey(e) && hide()}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Back text={t('player.card.hold')} />
        {held && (
          <div className="b-card__face" data-role-face data-side={ROLE_SIDE[role]}>
            <Emblem id={role} />
            <span className="b-side">{t(`side.${ROLE_SIDE[role]}`)}</span>
            <p className="b-card__text">{roleCard(role)}</p>
          </div>
        )}
      </div>
      <p className="b-hint">{t('player.card.release')}</p>
    </>
  );
}
