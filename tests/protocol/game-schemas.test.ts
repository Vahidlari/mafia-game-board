// The God command schemas (S8 decision 10) agree with the engine's command payloads, and refuse unknown fields.
import { expect, expectTypeOf, test } from 'vitest';
import type { CommandPayloads, CommandType } from '../../src/engine/index.ts';
import { ENGINE_PAYLOADS, FILLED_COMMANDS, parseGodCommand, type EngineCommandType, type EnginePayloads } from '../../src/protocol/game.ts';
import { SERVER_KEYS } from '../../src/protocol/keys.ts';
import { ENGINE_KEYS } from '../../src/engine/index.ts';

type Agree = { [T in EngineCommandType]: EnginePayloads[T] extends CommandPayloads[T] ? true : false };

test('[A4] every engine command has a strict schema whose payload type is the engine\'s', () => {
  expectTypeOf<Agree[EngineCommandType]>().toEqualTypeOf<true>();
  expectTypeOf<EngineCommandType | (typeof FILLED_COMMANDS)[number]>().toEqualTypeOf<CommandType>();
  expect(Object.keys(ENGINE_PAYLOADS).length + FILLED_COMMANDS.length).toBe(38);
  expect(parseGodCommand('startDay', { startSeat: 1 })).toEqual({ kind: 'engine', type: 'startDay', payload: { startSeat: 1 } });
  expect(parseGodCommand('startDay', { startSeat: 1, audience: 'god' })).toBeNull();
  expect(parseGodCommand('deal', undefined)).toEqual({ kind: 'engine', type: 'deal', payload: {} });
  expect(parseGodCommand('createGame', { theme: 'b', gameId: 'x' })).toBeNull();
  expect(parseGodCommand('addPlayer', { newProfile: { name: 'a', avatar: 'set:owl' } })).toMatchObject({ kind: 'server' });
  expect(parseGodCommand('dance', {})).toBeNull();
  // No server key repeats an engine key.
  const engine = new Set<string>(Object.values(ENGINE_KEYS).flat());
  expect(SERVER_KEYS.filter((k) => engine.has(k))).toEqual([]);
});
