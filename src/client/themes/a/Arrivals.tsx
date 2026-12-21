// The players who have come, as round portraits under the lamp with their names.
import type { RosterEntry } from '../../../views/types.ts';
import { Name } from '../../shared/Name.tsx';
import { Avatar } from '../../shared/ui/Avatar.tsx';

export function Arrivals({ roster }: { roster: RosterEntry[] }) {
  return (
    <ul className="a-people">
      {roster.map((p) => (
        <li key={p.id} className="a-person" data-arrival={p.id}>
          <Avatar name={p.name} avatar={p.avatar} />
          <Name>{p.name}</Name>
        </li>
      ))}
    </ul>
  );
}
