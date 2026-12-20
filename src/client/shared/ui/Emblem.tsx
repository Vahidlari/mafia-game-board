// A role's emblem, tinted by the theme through a mask, with the role name; without art, the theme's frame with
// the name inside (UX11).
import { artUrl } from '../art.ts';
import { roleName } from '../content.ts';
import type { RoleId } from '../roles.ts';

export function Emblem({ id }: { id: RoleId }) {
  const url = artUrl('roles', id);
  if (!url) {
    return (
      <span className="emblem emblem--frame">
        <span className="emblem__name">{roleName(id)}</span>
      </span>
    );
  }
  const mask = `url("${url}")`;
  return (
    <span className="emblem emblem--art">
      <span className="emblem__mask" style={{ maskImage: mask, WebkitMaskImage: mask }} aria-hidden="true" />
      <span className="emblem__name">{roleName(id)}</span>
    </span>
  );
}
