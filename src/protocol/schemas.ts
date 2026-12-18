// Inbound validation: every client frame is checked by a strict schema, so unknown fields (an
// `audience` in hello, for example) are refused.
import { z } from 'zod';
import type { ClientFrame } from './frames.ts';

const id = z.string().min(1).max(128);

export const helloSchema = z
  .object({
    frame: z.literal('hello'),
    clientId: id,
    entry: z.enum(['player', 'god', 'screen']),
    token: z.string().min(1).max(256).optional(),
    pairCode: z.string().regex(/^\d{6}$/).optional(),
  })
  .strict();

export const commandSchema = z
  .object({
    frame: z.literal('command'),
    id: z.uuid(),
    type: z.string().min(1).max(64),
    payload: z.unknown(),
    at: z.string().max(256),
  })
  .strict();

const AVATAR = /^set:[a-z0-9-]{1,32}$/;

export const joinSchema = z.union([
  z.object({ frame: z.literal('join'), id, profileId: id }).strict(),
  z
    .object({
      frame: z.literal('join'),
      id,
      newProfile: z.object({ name: z.string().max(64), avatar: z.string().regex(AVATAR).nullable() }).strict(),
    })
    .strict(),
]);

export const pairRequestSchema = z.object({ frame: z.literal('pairRequest') }).strict();

export const pairDecisionSchema = z
  .object({ frame: z.literal('pairDecision'), requestId: id, allow: z.boolean() })
  .strict();

export const pingSchema = z.object({ frame: z.literal('ping'), t0: z.number().finite() }).strict();

export const clientFrameSchema = z.union([
  helloSchema,
  commandSchema,
  joinSchema,
  pairRequestSchema,
  pairDecisionSchema,
  pingSchema,
]);

/** Parses one text frame; `null` when it is not valid JSON or not a valid client frame. */
export function parseClientFrame(text: string): ClientFrame | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const result = clientFrameSchema.safeParse(data);
  return result.success ? (result.data as ClientFrame) : null;
}
