// Lint fixture, linted as if it were src/engine/fixture.ts: draws its own random number.
export const roll = (): number => Math.floor(Math.random() * 6) + 1;
