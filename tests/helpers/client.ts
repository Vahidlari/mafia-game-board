// A raw protocol client over Node's global WebSocket that records every frame it receives.
import { waitFor } from './wait.ts';

export type Frame = { frame: string; [key: string]: unknown };
export type ViewFrame = { frame: 'view'; v: number; serverNow: number; view: Record<string, unknown> };

export type TestClient = {
  /** Every frame received, parsed, in order. */
  frames: Frame[];
  /** Every frame received, as the raw text sent by the server. */
  raw: string[];
  closeCode: number | null;
  views(): ViewFrame[];
  lastView(): ViewFrame | undefined;
  send(frame: unknown): void;
  /** Waits for a frame matching `pred` that arrived at index >= `from`. */
  next(pred: (f: Frame) => boolean, from?: number, ms?: number): Promise<Frame>;
  /** Waits for the next view frame after `from` frames. */
  nextView(from?: number, ms?: number): Promise<ViewFrame>;
  closed(ms?: number): Promise<number>;
  close(): void;
};

let counter = 0;

export function rawClient(wsUrl: string, first: unknown | null): TestClient {
  const ws = new WebSocket(wsUrl);
  const frames: Frame[] = [];
  const raw: string[] = [];
  const state = { closeCode: null as number | null };
  ws.onopen = () => {
    if (first !== null) ws.send(typeof first === 'string' ? first : JSON.stringify(first));
  };
  ws.onmessage = (e) => {
    const text = String(e.data);
    raw.push(text);
    frames.push(JSON.parse(text) as Frame);
  };
  ws.onclose = (e) => {
    state.closeCode = e.code;
  };
  const c: TestClient = {
    frames,
    raw,
    get closeCode() {
      return state.closeCode;
    },
    views: () => frames.filter((f): f is Frame & ViewFrame => f.frame === 'view'),
    lastView: () => c.views().at(-1),
    send: (frame) => ws.send(typeof frame === 'string' ? frame : JSON.stringify(frame)),
    next: (pred, from = 0, ms = 3000) => waitFor(() => frames.slice(from).find(pred), ms, 'frame'),
    nextView: async (from = 0, ms = 3000) =>
      (await waitFor(() => frames.slice(from).find((f) => f.frame === 'view'), ms, 'view frame')) as unknown as ViewFrame,
    closed: (ms = 3000) => waitFor(() => state.closeCode, ms, 'socket close'),
    close: () => ws.close(),
  };
  return c;
}

export type HelloExtra = { token?: string; pairCode?: string };

export function client(wsUrl: string, entry: 'player' | 'god' | 'screen', extra: HelloExtra = {}): TestClient {
  counter += 1;
  return rawClient(wsUrl, { frame: 'hello', clientId: `test-${counter}`, entry, ...extra });
}

/** Pairs a God device with the current code; returns the client and its token. */
export async function pairGod(wsUrl: string, code: string): Promise<{ god: TestClient; token: string }> {
  const god = client(wsUrl, 'god', { pairCode: code });
  const session = await god.next((f) => f.frame === 'session');
  const token = session.token;
  if (typeof token !== 'string') throw new Error('pairing gave no token');
  await waitFor(() => god.views().find((v) => v.view.audience === 'god'), 3000, 'god view');
  return { god, token };
}

export function uuid(): string {
  return crypto.randomUUID();
}

export function command(type: string, at: string, payload: unknown = {}, id = uuid()) {
  return { frame: 'command', id, type, payload, at };
}
