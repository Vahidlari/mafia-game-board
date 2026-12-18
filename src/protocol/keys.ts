// Refusal keys the game room's server code adds to the engine's (S8). The Persian text is in plans/S8/plan.md and goes
// to fa.json as `refusal.<key>`. None repeats an engine key; `stale`, `notAllowed`, `badCommand`, `noGame`,
// `nameTaken` and `profileInGame` are reused.
export const SERVER_KEYS = [
  'nothingToUndo',
  'profileClaimed',
  'joinClosed',
  'alreadyJoined',
  'unknownProfile',
  'badName',
  'imageTooBig',
  'badImage',
  'saveFailed',
] as const;
export type ServerKey = (typeof SERVER_KEYS)[number];
