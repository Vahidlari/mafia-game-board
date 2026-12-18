// Player profiles kept on the laptop (UX8): data/profiles.json. An unreadable file is renamed profiles.bad.json
// so nothing is overwritten, and the server starts with no profiles.
import { renameSync } from 'node:fs';
import { z } from 'zod';
import type { ProfileId } from '../../engine/index.ts';
import { readJson, writeJsonAtomic } from './json.ts';

export type Profile = { profileId: ProfileId; name: string; avatar: string | null };

const schema = z
  .object({
    profiles: z.array(z.object({ profileId: z.string().min(1), name: z.string(), avatar: z.string().nullable() }).strict()),
  })
  .strict();

export function loadProfiles(file: string): { profiles: Profile[]; bad: boolean } {
  try {
    const raw = readJson(file);
    if (raw === undefined) return { profiles: [], bad: false };
    return { profiles: schema.parse(raw).profiles, bad: false };
  } catch {
    try {
      renameSync(file, file.replace(/\.json$/, '.bad.json'));
    } catch {
      // Nothing to keep.
    }
    return { profiles: [], bad: true };
  }
}

export function saveProfiles(file: string, profiles: Profile[]): void {
  writeJsonAtomic(file, { profiles: profiles.map((p) => ({ profileId: p.profileId, name: p.name, avatar: p.avatar })) });
}
