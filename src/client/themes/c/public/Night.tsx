// The night scene: a dark desk with one closed folder, and no text.
import { Folder } from '../Marks.tsx';

export function Night() {
  return (
    <div className="c-night c-night--tv" data-screen="night" data-layout="c">
      <span className="c-veil" aria-hidden="true" />
      <Folder />
    </div>
  );
}
