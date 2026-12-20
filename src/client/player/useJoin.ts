// Joining: claim a profile or make a new one, remember it for the next game, and upload the new player's photo
// once the server has let him in.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Connection, Status } from '../shared/net/index.ts';
import { uploadAvatar } from '../shared/photo.ts';
import type { ReasonLike } from '../shared/reason.ts';

const LAST_KEY = 'mafia.lastProfile';
const FAILED_MS = 4000;

/** A claimed profile is remembered by its id; a new one only by its name, as the phone never learns its id. */
export type LastProfile = { profileId?: string; name: string };

export function lastProfile(): LastProfile | null {
  try {
    return JSON.parse(localStorage.getItem(LAST_KEY) ?? 'null') as LastProfile | null;
  } catch {
    return null;
  }
}

export const isLast = (p: { profileId: string; name: string }, last: LastProfile | null): boolean =>
  !!last && (last.profileId ? p.profileId === last.profileId : p.name === last.name);

type Request = { id: string; remember: LastProfile; photo: Blob | null };

export function useJoin(conn: Connection, status: Status) {
  const [pending, setPending] = useState(false);
  const [refusal, setRefusal] = useState<ReasonLike | null>(null);
  const [upload, setUpload] = useState<'idle' | 'busy' | 'failed'>('idle');
  const request = useRef<Request | null>(null);

  useEffect(
    () =>
      conn.subscribe((event) => {
        const sent = request.current;
        if (event.kind !== 'ack' || !sent || event.ack.id !== sent.id) return;
        request.current = null;
        setPending(false);
        if (!event.ack.ok) {
          setRefusal(event.ack.refused);
          return;
        }
        localStorage.setItem(LAST_KEY, JSON.stringify(sent.remember));
        if (!sent.photo) return;
        setUpload('busy');
        void uploadAvatar(sent.photo, localStorage.getItem('mafia.token.player') ?? '').then((ok) => setUpload(ok ? 'idle' : 'failed'));
      }),
    [conn],
  );

  // A join sent on a socket that dropped is lost; let the player tap again.
  useEffect(() => {
    if (status === 'open') return;
    request.current = null;
    setPending(false);
  }, [status]);

  useEffect(() => {
    if (upload !== 'failed') return;
    const h = setTimeout(() => setUpload('idle'), FAILED_MS);
    return () => clearTimeout(h);
  }, [upload]);

  const claim = (profile: { profileId: string; name: string }) => {
    setRefusal(null);
    setPending(true);
    request.current = { id: conn.join({ profileId: profile.profileId }), remember: { profileId: profile.profileId, name: profile.name }, photo: null };
  };
  const create = (name: string, avatar: string | null, photo: Blob | null) => {
    setRefusal(null);
    setPending(true);
    request.current = { id: conn.join({ newProfile: { name, avatar } }), remember: { name }, photo };
  };
  const clearRefusal = useCallback(() => setRefusal(null), []);

  return { pending, refusal, upload, claim, create, clearRefusal };
}

export type Join = ReturnType<typeof useJoin>;
