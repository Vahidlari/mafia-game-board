// A photo is shrunk on God's phone (A12): a canvas at most 512 px wide, JPEG, then uploaded with the God token.
const MAX_WIDTH = 512;
const MAX_BYTES = 300 * 1024;

export type Upload = { ok: true; avatar: string } | { ok: false; key: string };

async function shrink(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_WIDTH / img.naturalWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = (quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    const first = await jpeg(0.85);
    return first && first.size > MAX_BYTES ? jpeg(0.7) : first;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function uploadPhoto(file: File, profileId: string): Promise<Upload> {
  const blob = await shrink(file);
  if (!blob) return { ok: false, key: 'badImage' };
  try {
    const res = await fetch(`/api/avatar?profile=${encodeURIComponent(profileId)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('mafia.token.god') ?? ''}` },
      body: blob,
    });
    return (await res.json()) as Upload;
  } catch {
    return { ok: false, key: 'saveFailed' };
  }
}
