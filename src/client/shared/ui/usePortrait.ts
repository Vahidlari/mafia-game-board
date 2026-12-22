// A role's portrait, loaded and decoded in the background so that the first hold shows it at once (S24). The image is
// never attached to the page. With no role (not dealt, or paper cards before the end of the introduction night) nothing
// is requested. A failure or a missing file leaves `ready` false and the caller draws the emblem.
import { useEffect, useState } from 'react';
import { artUrl } from '../art.ts';
import type { RoleId } from '../roles.ts';

export function usePortrait(role: RoleId | undefined): { url: string | null; ready: boolean } {
  const url = role ? artUrl('portraits', role) : null;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    if (!url) return;
    let live = true;
    const img = new Image();
    img.src = url;
    img.decode().then(
      () => live && setReady(true),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [url]);
  return { url, ready };
}
