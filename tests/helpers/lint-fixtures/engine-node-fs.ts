// Lint fixture, linted as if it were src/engine/fixture.ts: imports a Node built-in.
import { readFileSync } from 'node:fs';

export const load = (file: string): string => readFileSync(file, 'utf8');
