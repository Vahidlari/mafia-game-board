// Which of a narrator event's variants to read: a stable hash of the game and the key, so a reload keeps the line.
export function variantFor(gameId: string, key: string): number {
  let h = 2166136261;
  for (const c of `${gameId}/${key}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
