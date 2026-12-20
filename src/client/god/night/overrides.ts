// The one other outcome God may give each line kind (the engine's allowed pairs, pinned by a test). Answer and
// Dizziness lines have none: the engine refuses to override them.
export const OTHER_OUTCOME = {
  death: ['dies', 'lives'],
  shield: ['shieldBreaks', 'shieldHolds'],
  silence: ['silenced', 'none'],
  purchase: ['bought', 'none'],
  inquiry: ['inquiryGiven', 'none'],
} as const satisfies Record<string, readonly [string, string]>;

/** The outcome a tap on a line gives, or null when the line cannot be changed. */
export function flipOf(lineKey: string, outcome: string): string | null {
  const pair: readonly string[] | undefined = (OTHER_OUTCOME as Record<string, readonly [string, string]>)[lineKey.slice(0, lineKey.indexOf(':'))];
  return pair ? (pair[0] === outcome ? pair[1] : pair[0]) : null;
}
