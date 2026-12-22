// A role's portrait in the frame of the theme (S24): A a rounded amber-rimmed spotlight, B an arch on navy, C a taped
// Polaroid. The frame has the same size whether the image is ready or not; while it is not (or it failed), the role's
// emblem fills it. Decorative: empty alt, hidden from the reader (the name sits beside it).
import { artUrl } from '../art.ts';
import type { RoleId } from '../roles.ts';
import './portrait.css';

export function RolePortrait({ role, theme, url, ready }: { role: RoleId; theme: 'a' | 'b' | 'c'; url: string | null; ready: boolean }) {
  const shown = ready && url;
  const emblem = artUrl('roles', role);
  const mask = emblem ? `url("${emblem}")` : undefined;
  return (
    <span className={`role-portrait role-portrait--${theme}`} data-portrait={shown ? 'ready' : 'fallback'} aria-hidden="true">
      {shown ? (
        <img src={url} alt="" decoding="sync" draggable={false} />
      ) : (
        <span className="role-portrait__emblem" style={{ maskImage: mask, WebkitMaskImage: mask }} />
      )}
    </span>
  );
}
