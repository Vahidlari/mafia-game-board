// Lint fixture, linted as if it were src/client/god/fixture.ts: reaches into the server.
import { startServer } from '../../server/app.ts';

export const start = startServer;
