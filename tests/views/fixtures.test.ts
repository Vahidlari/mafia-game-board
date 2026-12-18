// The fixture games the screenshot runner loads (D9) are exactly what build.ts produces, and each folds.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { fold } from '../../src/engine/index.ts';
import { FIXTURE_NAMES, buildFixtureGames, fixtureFile } from '../fixtures/games/build.ts';

test('[D9] every fixture game folds and equals what build.ts produces', () => {
  const built = buildFixtureGames();
  const phases: string[] = [];
  for (const name of FIXTURE_NAMES) {
    const file = JSON.parse(readFileSync(fixtureFile(name), 'utf8')) as unknown;
    expect(file, name).toEqual(JSON.parse(JSON.stringify(built[name])));
    const state = fold(built[name].events);
    expect(state?.seq, name).toBe(built[name].events.length);
    phases.push(state?.ended ? 'ended' : `${state?.phase}${state?.day?.vote ? '+vote' : ''}${state?.timer ? '+timer' : ''}`);
  }
  expect(phases).toEqual(['lobby', 'dealt', 'night', 'morning', 'day+timer', 'day+vote+timer', 'ended']);
});
