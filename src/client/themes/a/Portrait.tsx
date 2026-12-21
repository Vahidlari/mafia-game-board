// A portrait with the «out» badge inside its box, so the badge never covers the name below (S15 review 3).
import type { RosterEntry } from '../../../views/types.ts';
import { t } from '../../shared/i18n.ts';
import { Avatar } from '../../shared/ui/Avatar.tsx';

export function Portrait({ p }: { p: RosterEntry }) {
  return (
    <span className="a-portrait" data-portrait-out={p.alive ? undefined : ''}>
      <Avatar name={p.name} avatar={p.avatar} />
      {!p.alive && <span className="a-tag a-tag--out a-tag--over">{t('player.roster.out')}</span>}
    </span>
  );
}
