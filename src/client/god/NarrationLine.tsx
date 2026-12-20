// A narrator line for God to read aloud; `{name}` and `{names}` become isolated player names.
import { Fragment } from 'react';
import { narration } from '../shared/content.ts';
import { Name } from '../shared/Name.tsx';
import { variantFor } from './night/narrate.ts';

type Props = { game: { id: string; night?: { n: number } }; event: string; names?: string[]; className?: string };

export function NarrationLine({ game, event, names, className = 'narration' }: Props) {
  const line = narration(event, variantFor(`${game.id}:${game.night?.n ?? 0}`, event));
  return (
    <p className={className} data-line-read>
      {line.split(/(\{names?\})/).map((part, i) =>
        /^\{names?\}$/.test(part) ? (
          <Fragment key={i}>
            {(names ?? []).map((name, j) => (
              <Fragment key={j}>
                {j > 0 && '، '}
                <Name>{name}</Name>
              </Fragment>
            ))}
          </Fragment>
        ) : (
          part
        ),
      )}
    </p>
  );
}
