// Art from assets/, bundled at build time and picked through assets/manifest.json (maps from id to file).
// A missing manifest, entry or file gives null, and the caller draws its fallback.
export type ArtKind = 'roles' | 'cards' | 'cardbacks' | 'avatars' | 'portraits';
export type Manifest = Partial<Record<ArtKind, Record<string, string>>>;

const DIRS: Record<ArtKind, string> = { roles: 'emblems', cards: 'emblems', cardbacks: 'cardbacks', avatars: 'avatars', portraits: 'portraits' };

/** `files` maps a path under assets/ to its URL. An entry is that path, or a file name in the kind's folder. */
export function resolveArt(manifest: Manifest | null, files: Record<string, string>, kind: ArtKind, id: string): string | null {
  const entry = manifest?.[kind]?.[id];
  if (!entry) return null;
  return files[entry] ?? files[`${DIRS[kind]}/${entry}`] ?? null;
}

let bundled: { manifest: Manifest | null; files: Record<string, string> } | null = null;

// The globs sit inside a function so that Node (the browserless tests) can import this module.
function bundle() {
  if (bundled) return bundled;
  const manifests = import.meta.glob<Manifest>('../../../assets/manifest.json', { eager: true, import: 'default' });
  const found = import.meta.glob<string>('../../../assets/{emblems,cardbacks,avatars}/*.svg', { eager: true, query: '?url', import: 'default' });
  const photos = import.meta.glob<string>('../../../assets/portraits/*.webp', { eager: true, query: '?url', import: 'default' });
  const files = Object.fromEntries(Object.entries({ ...found, ...photos }).map(([file, url]) => [file.slice(file.indexOf('assets/') + 'assets/'.length), url]));
  bundled = { manifest: Object.values(manifests)[0] ?? null, files };
  return bundled;
}

export function artUrl(kind: ArtKind, id: string): string | null {
  const { manifest, files } = bundle();
  return resolveArt(manifest, files, kind, id);
}

/** The ids of a kind that have a file. */
export function artIds(kind: ArtKind): string[] {
  return Object.keys(bundle().manifest?.[kind] ?? {}).filter((id) => artUrl(kind, id) !== null);
}
