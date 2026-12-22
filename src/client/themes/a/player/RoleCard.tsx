// The dark role card with the amber wax seal. Its face is put in the page only while it is held, so at rest the page
// names no role. The face opens with a 250 ms fade.
import type { KeyboardEvent } from 'react';
import { useCard } from '../../../player/useCard.ts';
import { artUrl } from '../../../shared/art.ts';
import { roleCard } from '../../../shared/content.ts';
import { t } from '../../../shared/i18n.ts';
import { ROLE_SIDE, type RoleId } from '../../../shared/roles.ts';
import { Emblem } from '../../../shared/ui/Emblem.tsx';
import { RolePortrait } from '../../../shared/ui/RolePortrait.tsx';
import { usePortrait } from '../../../shared/ui/usePortrait.ts';
import { Seal } from '../Seal.tsx';

function Back({ text }: { text: string }) {
  const art = artUrl('cardbacks', 'a');
  return (
    <div className="a-card__back">
      {art ? <img className="a-card__art" src={art} alt="" /> : <Seal />}
      <p>{text}</p>
    </div>
  );
}

const isHoldKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

export function RoleCard({ role }: { role: RoleId | undefined }) {
  const { held, show, hide } = useCard();
  const portrait = usePortrait(role);
  if (!role) {
    return (
      <div className="a-card a-card--paper" data-role-card>
        <Back text={t('player.card.paper')} />
      </div>
    );
  }
  return (
    <>
      <div
        className="a-card"
        data-role-card
        data-held={held ? '' : undefined}
        data-portrait-ready={portrait.ready ? '' : undefined}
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
          <div className="a-card__face role-face" data-role-face data-side={ROLE_SIDE[role]}>
            <RolePortrait role={role} theme="a" url={portrait.url} ready={portrait.ready} />
            <div className="role-face__id">
              <Emblem id={role} />
            </div>
            <span className="a-side">{t(`side.${ROLE_SIDE[role]}`)}</span>
            <p className="a-card__text">{roleCard(role)}</p>
          </div>
        )}
      </div>
      <p className="a-hint">{t('player.card.release')}</p>
    </>
  );
}
