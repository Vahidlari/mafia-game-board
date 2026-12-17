import type { ReactNode } from 'react';

/** A player name: isolated from the Persian sentence around it, and left out of the Latin-letter check. */
export function Name({ children }: { children: ReactNode }) {
  return <bdi data-latin="name">{children}</bdi>;
}
