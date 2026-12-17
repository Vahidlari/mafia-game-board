// RFC 4122 version 4 ids from `crypto.getRandomValues`. Plain-HTTP pages are not a secure context, so
// `crypto.randomUUID` is not available on the phones.

export type RandomBytes = (n: number) => Uint8Array;

const defaultRandomBytes: RandomBytes = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

export function uuid(randomBytes: RandomBytes = defaultRandomBytes): string {
  const b = Uint8Array.from(randomBytes(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
