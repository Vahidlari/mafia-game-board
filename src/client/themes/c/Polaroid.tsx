// A polaroid: the photo with the seat number in a corner and, when the player is out, the red "out" stamp inside the
// photo (never over the name below it). The roster, the board, the arrivals and the end all use it.
import type { ReactNode } from 'react';
import type { RosterEntry } from '../../../views/types.ts';
import { toFaDigits } from '../../shared/format.ts';
import { t } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { Avatar } from '../../shared/ui/Avatar.tsx';
import { Stamp } from './Marks.tsx';

export function Polaroid({ p, children }: { p: RosterEntry; children?: ReactNode }) {
  return (
    <div className="c-pol" data-alive={p.alive ? 'yes' : 'no'}>
      <span className="c-pol__photo" data-portrait-out={p.alive ? undefined : ''}>
        <Avatar name={p.name} avatar={p.avatar} />
        {p.seat !== null && <span className="c-pol__seat">{toFaDigits(p.seat)}</span>}
        {!p.alive && <Stamp text={t('player.roster.out')} className="c-stamp--out" thump badge />}
      </span>
      <span className="c-pol__name">
        <Name>{p.name}</Name>
      </span>
      {children}
    </div>
  );
}
