// A phone's photo is shrunk before upload (A12): at most 512 px on its longer side, JPEG, then sent with the
// player token. God's console keeps its own copy until a later step.
const MAX_SIDE = 512;
const MAX_BYTES = 300 * 1024;

export async function shrinkPhoto(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = (quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    const first = await jpeg(0.85);
    return first && first.size > MAX_BYTES ? await jpeg(0.7) : first;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function uploadAvatar(blob: Blob, token: string, profileId?: string): Promise<boolean> {
  const query = profileId ? `?profile=${encodeURIComponent(profileId)}` : '';
  try {
    const res = await fetch(`/api/avatar${query}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: blob });
    return ((await res.json()) as { ok: boolean }).ok;
  } catch {
    return false;
  }
}
