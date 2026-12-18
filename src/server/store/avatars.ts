// Uploaded photos (S8 decision 9): data/avatars/<profileId>-<n>.<jpg|webp>. The server only checks the magic bytes
// and the size; the phone has already shrunk the photo (A12).
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const MAX_AVATAR_BYTES = 300 * 1024;
export const AVATAR_FILE = /^[A-Za-z0-9_-]{1,64}-\d{1,6}\.(jpg|webp)$/;

/** JPEG `FF D8 FF` or WebP `RIFF....WEBP`; null for anything else. */
export function imageKind(bytes: Uint8Array): 'jpg' | 'webp' | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  const ascii = (from: number, to: number) => Buffer.from(bytes.subarray(from, to)).toString('latin1');
  if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
  return null;
}

/** The next file name for a profile: the number after its current photo's, so phones never show a cached one. */
export function nextAvatarFile(profileId: string, current: string | null, ext: 'jpg' | 'webp'): string {
  const m = current?.match(/^photo:.+-(\d+)\.(jpg|webp)$/);
  return `${profileId}-${m ? Number(m[1]) + 1 : 1}.${ext}`;
}

export function writeAvatar(dir: string, file: string, bytes: Uint8Array): void {
  if (!AVATAR_FILE.test(file)) throw new Error(`bad avatar file name: ${file}`);
  mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, `${file}.${process.pid}.tmp`);
  writeFileSync(tmp, bytes);
  // Same rename as the JSON files: a crash leaves no half photo.
  renameSync(tmp, path.join(dir, file));
}
