// A player's arched portrait: the uploaded photo or the chosen set avatar, else the first letter of the name.
import { artUrl } from '../art.ts';

function source(avatar: string | null): string | null {
  if (avatar?.startsWith('photo:')) return `/avatars/${avatar.slice('photo:'.length)}`;
  if (avatar?.startsWith('set:')) return artUrl('avatars', avatar.slice('set:'.length));
  return null;
}

export function Avatar({ name, avatar }: { name: string; avatar: string | null }) {
  const src = source(avatar);
  if (src) return <img className="avatar avatar__img" src={src} alt="" />;
  return (
    <span className="avatar" data-latin="name" aria-hidden="true">
      {[...name][0]}
    </span>
  );
}
