// Photo upload and serving (S8 decision 9). `POST /api/avatar[?profile=<id>]` takes the raw bytes with
// `Authorization: Bearer <token>`: a player uploads for himself, God for any profile. The server checks the magic
// bytes and the 300 KB cap and answers `{ok, avatar}` or `{ok:false, key}`. `GET /avatars/<file>` serves the photo.
import { readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { AVATAR_FILE, MAX_AVATAR_BYTES, imageKind, nextAvatarFile, writeAvatar } from '../store/avatars.ts';

/** Bodies past this are cut off at once; between the cap and this they are read and refused. */
const HARD_LIMIT = 8 * 1024 * 1024;

export type AvatarDeps = {
  dir: string;
  audienceOf(token: string): { kind: 'god' } | { kind: 'player'; playerId: string } | null;
  room: {
    profileOfPlayer(playerId: string): string | null;
    /** A saved profile, or one of the current game's players. */
    hasProfile(profileId: string): boolean;
    currentAvatar(profileId: string): string | null;
    setPhoto(profileId: string, avatar: string, env: { now: number }): void;
  };
  now: () => number;
  /** After a stored photo: views may have changed. */
  onChange: () => void;
};

const json = (res: ServerResponse, status: number, body: unknown) => {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(Buffer.byteLength(text)), 'Cache-Control': 'no-store' });
  res.end(text);
};

/** Handles the two avatar routes; false for any other request. */
export function createAvatarHandler(deps: AvatarDeps): (req: IncomingMessage, res: ServerResponse) => boolean {
  const upload = (req: IncomingMessage, res: ServerResponse, query: URLSearchParams) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size <= MAX_AVATAR_BYTES + 1) chunks.push(chunk);
      if (size > HARD_LIMIT) req.destroy();
    });
    req.on('end', () => {
      const header = req.headers.authorization ?? '';
      const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
      const audience = token ? deps.audienceOf(token) : null;
      if (!audience) return json(res, 401, { ok: false, key: 'notAllowed' });
      const profileId = audience.kind === 'god' ? (query.get('profile') ?? '') : deps.room.profileOfPlayer(audience.playerId);
      if (!profileId) return json(res, 403, { ok: false, key: 'notAllowed' });
      if (!deps.room.hasProfile(profileId)) return json(res, 404, { ok: false, key: 'unknownProfile' });
      if (size > MAX_AVATAR_BYTES) return json(res, 413, { ok: false, key: 'imageTooBig' });
      const bytes = Buffer.concat(chunks);
      const kind = imageKind(bytes);
      if (!kind) return json(res, 415, { ok: false, key: 'badImage' });
      const file = nextAvatarFile(profileId, deps.room.currentAvatar(profileId), kind);
      if (!AVATAR_FILE.test(file)) return json(res, 400, { ok: false, key: 'badCommand' });
      try {
        writeAvatar(deps.dir, file, bytes);
      } catch {
        return json(res, 500, { ok: false, key: 'saveFailed' });
      }
      const avatar = `photo:${file}`;
      deps.room.setPhoto(profileId, avatar, { now: deps.now() });
      deps.onChange();
      json(res, 200, { ok: true, avatar });
    });
  };

  const serve = (req: IncomingMessage, res: ServerResponse, name: string) => {
    let file: string;
    try {
      file = decodeURIComponent(name);
    } catch {
      file = '';
    }
    const full = path.join(deps.dir, file);
    let bytes: Buffer | null = null;
    if (AVATAR_FILE.test(file)) {
      try {
        if (statSync(full).isFile()) bytes = readFileSync(full);
      } catch {
        bytes = null;
      }
    }
    if (!bytes) {
      res.writeHead(404, { 'Content-Length': '0' });
      res.end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': file.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
      'Content-Length': String(bytes.length),
      'Cache-Control': 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  };

  return (req, res) => {
    const [raw, search = ''] = (req.url ?? '').split('?');
    if (raw === '/api/avatar') {
      if (req.method !== 'POST') json(res, 405, { ok: false, key: 'badCommand' });
      else upload(req, res, new URLSearchParams(search));
      return true;
    }
    if (raw.startsWith('/avatars/') && (req.method === 'GET' || req.method === 'HEAD')) {
      serve(req, res, raw.slice('/avatars/'.length));
      return true;
    }
    return false;
  };
}
