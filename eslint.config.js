// ESLint flat config (architecture A8): typescript-eslint recommended + strict (untyped), the folder
// boundaries of the architecture "Module layout" table, and the purity ban for src/engine/.
import { builtinModules } from 'node:module';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

// Import paths are matched by folder name segments, so a relative path ("../../server/app.ts") and a
// root path ("src/server/app.ts") are caught alike.
const segment = (...names) => `(^|/)(${names.join('|')})(/|$)`;
// Files directly in src/server/ (the "rest" of the server) and its non-core folders.
const SERVER_REST = '(^|/)(app|main|lan|qr|terminal|keepawake)(\\.ts)?$';
const PACKAGES = '^(?![./])';

const forbid = (regex, message, allowTypeImports = false) => ({ regex, message, allowTypeImports });

const boundary = (files, patterns, ignores = []) => ({
  files,
  ignores,
  rules: { '@typescript-eslint/no-restricted-imports': ['error', { patterns }] },
});

const noClient = forbid(segment('client'), 'Only src/client/ may import client code.');

const builtins = [...new Set(builtinModules.flatMap((m) => [m, `node:${m}`, m.replace(/^node:/, '')]))];

export default tseslint.config(
  {
    ignores: ['dist/', 'reports/', 'data/', 'node_modules/', 'tests/helpers/lint-fixtures/', 'scripts/'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...tseslint.configs.strict,

  // src/engine/: nothing outside itself.
  boundary(['src/engine/**/*.ts'], [
    forbid(PACKAGES, 'The engine imports no package and no built-in module.'),
    forbid(segment('views', 'protocol', 'server', 'client'), 'The engine imports nothing outside src/engine/.'),
  ]),
  // src/views/: engine only.
  boundary(['src/views/**/*.ts'], [
    forbid(PACKAGES, 'Views import no package.'),
    forbid(segment('protocol', 'server', 'client'), 'Views import only the engine.'),
  ]),
  // src/protocol/: engine and views as types only.
  boundary(['src/protocol/**/*.ts'], [
    forbid(segment('server'), 'Protocol does not import the server.'),
    noClient,
    forbid(segment('engine', 'views'), 'Protocol imports engine and views as types only.', true),
  ]),
  // src/server/gateway/: engine, views, protocol, store, sessions.
  boundary(['src/server/gateway/**/*.ts'], [
    noClient,
    forbid(segment('timers', 'netcheck', 'http'), 'The gateway imports engine, views, protocol, store, sessions.'),
    forbid(SERVER_REST, 'The gateway imports engine, views, protocol, store, sessions.'),
  ]),
  // src/server/sessions/: protocol.
  boundary(['src/server/sessions/**/*.ts'], [
    noClient,
    forbid(segment('engine', 'views', 'gateway', 'store', 'timers', 'netcheck', 'http'), 'Sessions import only protocol.'),
    forbid(SERVER_REST, 'Sessions import only protocol.'),
  ]),
  // src/server/store/ and src/server/timers/: engine.
  boundary(['src/server/store/**/*.ts'], [
    noClient,
    forbid(segment('views', 'protocol', 'gateway', 'sessions', 'timers', 'netcheck', 'http'), 'Store imports only the engine.'),
    forbid(SERVER_REST, 'Store imports only the engine.'),
  ]),
  boundary(['src/server/timers/**/*.ts'], [
    noClient,
    forbid(segment('views', 'protocol', 'gateway', 'sessions', 'store', 'netcheck', 'http'), 'Timers import only the engine.'),
    forbid(SERVER_REST, 'Timers import only the engine.'),
  ]),
  // src/server/ rest: anything in src/ except the client.
  boundary(
    ['src/server/**/*.ts'],
    [noClient],
    ['src/server/gateway/**', 'src/server/sessions/**', 'src/server/store/**', 'src/server/timers/**'],
  ),
  // src/client/**: never the server.
  boundary(['src/client/**/*.ts', 'src/client/**/*.tsx'], [
    forbid(segment('server'), 'The client never imports server code.'),
  ]),
  // src/client/shared/: engine and views as types only.
  boundary(['src/client/shared/**/*.ts', 'src/client/shared/**/*.tsx'], [
    forbid(segment('server'), 'The client never imports server code.'),
    forbid(segment('engine', 'views'), 'Shared client code imports engine and views as types only.', true),
  ]),
  // src/client/god/: engine values allowed; views as types.
  boundary(['src/client/god/**/*.ts', 'src/client/god/**/*.tsx'], [
    forbid(segment('server'), 'The client never imports server code.'),
    forbid(segment('views'), 'The God client imports views as types only.', true),
  ]),
  // Player, public and themes: no engine at all.
  boundary(
    [
      'src/client/player/**/*.ts',
      'src/client/player/**/*.tsx',
      'src/client/public/**/*.ts',
      'src/client/public/**/*.tsx',
      'src/client/themes/**/*.ts',
      'src/client/themes/**/*.tsx',
    ],
    [
      forbid(segment('server'), 'The client never imports server code.'),
      forbid(segment('engine'), 'Player, public and theme code never imports the engine.'),
      forbid(segment('views'), 'Player, public and theme code imports views as types only.', true),
    ],
  ),
  // Engine purity: no clock, no randomness, no I/O, no DOM.
  {
    files: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...[
          'Date',
          'setTimeout',
          'setInterval',
          'setImmediate',
          'queueMicrotask',
          'performance',
          'crypto',
          'fetch',
          'WebSocket',
          'window',
          'document',
          'navigator',
          'localStorage',
          'process',
          'globalThis',
          'console',
        ].map((name) => ({ name, message: 'The engine is pure: time, randomness and I/O come through env.' })),
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'The engine is pure: random values come through env.' },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [...builtins, 'react', 'ws', 'qrcode'].map((name) => ({
            name,
            message: 'The engine imports no built-in module or I/O package.',
          })),
        },
      ],
    },
  },
);
