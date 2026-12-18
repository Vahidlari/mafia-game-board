// A player's arched portrait: the uploaded photo, else the first letter of the name.
export function Avatar({ name, avatar }: { name: string; avatar: string | null }) {
  if (avatar?.startsWith('photo:')) return <img className="avatar avatar__img" src={`/avatars/${avatar.slice('photo:'.length)}`} alt="" />;
  return (
    <span className="avatar" data-latin="name" aria-hidden="true">
      {[...name][0]}
    </span>
  );
}
