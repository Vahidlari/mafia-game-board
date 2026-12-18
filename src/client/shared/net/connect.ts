// The connection every screen uses (D6): one WebSocket, `hello` with the stored token, reconnect with
// backoff, a fresh full view on every connect, the God command queue, and the clock offset (A4, A5).
// Runs in browsers and in Node; every outside dependency can be injected.
import type { Ack, ClientFrame, Entry, HelloFrame, ServerFrame } from '../../../protocol/frames.ts';
import { clockOffset, sampleOf, type ClockSample } from './clock.ts';
import { uuid, type RandomBytes } from './uuid.ts';

export const BACKOFF_MS = [500, 1000, 2000, 3000] as const;
export const PROBE_TIMEOUT_MS = 2000;
export const SAMPLES_AFTER_CONNECT = 8;
export const SAMPLE_GAP_MS = 100;
export const SAMPLE_EVERY_MS = 30_000;
export const SAMPLE_WINDOW = 8;

const OPEN = 1;

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export interface WebSocketLike {
  readonly readyState: number;
  send(data: string): void;
  close(code?: number): void;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onclose: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
}
export type WebSocketCtor = new (url: string) => WebSocketLike;

export type Timers = {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
  setInterval(fn: () => void, ms: number): unknown;
  clearInterval(handle: unknown): void;
};

/** Registers a callback; returns a function that removes it. */
export type Hook = (fn: () => void) => () => void;

export type Status = 'connecting' | 'open' | 'closed';

export type NetEvent =
  | { kind: 'status'; status: Status }
  | { kind: 'view'; view: unknown }
  | { kind: 'ack'; ack: Ack }
  | { kind: 'clock'; offsetMs: number };

export type ConnectOptions = {
  url: string;
  entry: Entry;
  storage: StorageLike | null;
  WebSocket?: WebSocketCtor;
  now?: () => number;
  timers?: Timers;
  onVisible?: Hook;
  onOnline?: Hook;
  randomBytes?: RandomBytes;
};

export type Connection = {
  readonly status: Status;
  readonly view: unknown;
  readonly offsetMs: number;
  /** Commands sent or waiting, not acknowledged yet. */
  readonly pending: number;
  /** Clock samples in the current window. */
  readonly samples: number;
  subscribe(fn: (event: NetEvent) => void): () => void;
  /** Queues a God command; it is resent after reconnects until acknowledged. Returns its id. */
  command(type: string, payload: unknown, at: string): string;
  /** A phone claims a profile or makes a new one (UX8); the answer comes as the usual `ack` event, plus a token. */
  join(req: JoinRequest): string;
  pair(code: string): void;
  requestPair(): void;
  decidePair(requestId: string, allow: boolean): void;
  close(): void;
};

type Queued = { id: string; type: string; payload: unknown; at: string };

export type JoinRequest = { profileId: string } | { newProfile: { name: string; avatar: string | null } };

const defaultTimers: Timers = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (h) => globalThis.clearTimeout(h as number),
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval: (h) => globalThis.clearInterval(h as number),
};

type DocLike = { visibilityState?: string; addEventListener(t: string, fn: () => void): void; removeEventListener(t: string, fn: () => void): void };
type WinLike = { addEventListener(t: string, fn: () => void): void; removeEventListener(t: string, fn: () => void): void };

const defaultOnVisible: Hook = (fn) => {
  const doc = (globalThis as { document?: DocLike }).document;
  if (!doc) return () => undefined;
  const handler = () => {
    if (doc.visibilityState === 'visible') fn();
  };
  doc.addEventListener('visibilitychange', handler);
  return () => doc.removeEventListener('visibilitychange', handler);
};

const defaultOnOnline: Hook = (fn) => {
  const win = globalThis as unknown as Partial<WinLike>;
  if (typeof win.addEventListener !== 'function' || typeof win.removeEventListener !== 'function') return () => undefined;
  win.addEventListener('online', fn);
  return () => win.removeEventListener?.('online', fn);
};

export function connect(opts: ConnectOptions): Connection {
  const WS = opts.WebSocket ?? (globalThis.WebSocket as unknown as WebSocketCtor);
  const now = opts.now ?? (() => Date.now());
  const timers = opts.timers ?? defaultTimers;
  const tokenKey = opts.entry === 'screen' ? null : `mafia.token.${opts.entry}`;
  const clientId = uuid(opts.randomBytes);

  let ws: WebSocketLike | null = null;
  let status: Status = 'connecting';
  let view: unknown = null;
  let offsetMs = 0;
  let samples: ClockSample[] = [];
  let attempt = 0;
  let gotView = false;
  let pairCode: string | null = null;
  let stopped = false;
  let retry: unknown = null;
  let probe: unknown = null;
  let burst: unknown = null;
  let steady: unknown = null;
  const queue: Queued[] = [];
  const listeners = new Set<(event: NetEvent) => void>();

  const emit = (event: NetEvent) => {
    for (const fn of [...listeners]) fn(event);
  };
  const setStatus = (next: Status) => {
    if (status === next) return;
    status = next;
    emit({ kind: 'status', status });
  };
  const isOpen = () => ws !== null && ws.readyState === OPEN;
  const sendFrame = (frame: ClientFrame) => {
    if (isOpen()) ws?.send(JSON.stringify(frame));
  };

  const clearRetry = () => {
    if (retry !== null) timers.clearTimeout(retry);
    retry = null;
  };
  const clearProbe = () => {
    if (probe !== null) timers.clearTimeout(probe);
    probe = null;
  };
  const stopSampling = () => {
    if (burst !== null) timers.clearInterval(burst);
    if (steady !== null) timers.clearInterval(steady);
    burst = null;
    steady = null;
  };

  const ping = () => sendFrame({ frame: 'ping', t0: now() });

  const startSampling = () => {
    stopSampling();
    let sent = 1;
    ping();
    burst = timers.setInterval(() => {
      ping();
      sent += 1;
      if (sent >= SAMPLES_AFTER_CONNECT && burst !== null) {
        timers.clearInterval(burst);
        burst = null;
      }
    }, SAMPLE_GAP_MS);
    steady = timers.setInterval(ping, SAMPLE_EVERY_MS);
  };

  const scheduleRetry = () => {
    if (stopped || retry !== null) return;
    const delay = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)];
    attempt += 1;
    retry = timers.setTimeout(() => {
      retry = null;
      open();
    }, delay);
  };

  const flushQueue = () => {
    for (const c of queue) sendFrame({ frame: 'command', id: c.id, type: c.type, payload: c.payload, at: c.at });
  };

  const onFrame = (text: string) => {
    let frame: ServerFrame;
    try {
      frame = JSON.parse(text) as ServerFrame;
    } catch {
      return;
    }
    switch (frame.frame) {
      case 'view': {
        view = frame.view;
        attempt = 0;
        if (!samples.length) offsetMs = frame.serverNow - now();
        const first = !gotView;
        gotView = true;
        emit({ kind: 'view', view });
        if (first) {
          flushQueue();
          startSampling();
        }
        return;
      }
      case 'ack': {
        const i = queue.findIndex((c) => c.id === frame.id);
        if (i >= 0) queue.splice(i, 1);
        const ack: Ack = frame.ok ? { id: frame.id, ok: true } : { id: frame.id, ok: false, refused: frame.refused };
        emit({ kind: 'ack', ack });
        return;
      }
      case 'pong': {
        clearProbe();
        samples = [...samples, sampleOf(frame.t0, now(), frame.serverNow)].slice(-SAMPLE_WINDOW);
        offsetMs = clockOffset(samples) ?? offsetMs;
        emit({ kind: 'clock', offsetMs });
        return;
      }
      case 'session': {
        if (!tokenKey || !opts.storage) return;
        if (frame.token === null) opts.storage.removeItem(tokenKey);
        else opts.storage.setItem(tokenKey, frame.token);
        return;
      }
    }
  };

  function open() {
    clearRetry();
    clearProbe();
    stopSampling();
    if (stopped) return;
    gotView = false;
    setStatus('connecting');
    let sock: WebSocketLike;
    try {
      sock = new WS(opts.url);
    } catch {
      ws = null;
      setStatus('closed');
      scheduleRetry();
      return;
    }
    ws = sock;
    sock.onopen = () => {
      if (ws !== sock) return;
      const token = tokenKey && opts.storage ? opts.storage.getItem(tokenKey) : null;
      const hello: HelloFrame = { frame: 'hello', clientId, entry: opts.entry };
      if (token) hello.token = token;
      if (pairCode !== null) {
        hello.pairCode = pairCode;
        pairCode = null;
      }
      sock.send(JSON.stringify(hello));
      setStatus('open');
    };
    sock.onmessage = (ev) => {
      if (ws === sock) onFrame(String(ev.data));
    };
    sock.onerror = () => undefined;
    sock.onclose = () => {
      if (ws !== sock) return;
      ws = null;
      gotView = false;
      clearProbe();
      stopSampling();
      setStatus('closed');
      scheduleRetry();
    };
  }

  /** Drops the current socket (if any) and connects now. */
  const reconnectNow = () => {
    const old = ws;
    ws = null;
    if (old) {
      try {
        old.close();
      } catch {
        // already closing
      }
    }
    open();
  };

  const wake = () => {
    if (stopped) return;
    if (ws === null) {
      open();
      return;
    }
    if (!isOpen()) return; // still connecting
    ping();
    clearProbe();
    probe = timers.setTimeout(() => {
      probe = null;
      reconnectNow();
    }, PROBE_TIMEOUT_MS);
  };

  const unhook = [(opts.onVisible ?? defaultOnVisible)(wake), (opts.onOnline ?? defaultOnOnline)(wake)];

  open();

  return {
    get status() {
      return status;
    },
    get view() {
      return view;
    },
    get offsetMs() {
      return offsetMs;
    },
    get pending() {
      return queue.length;
    },
    get samples() {
      return samples.length;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    command(type, payload, at) {
      const id = uuid(opts.randomBytes);
      queue.push({ id, type, payload, at });
      if (gotView) sendFrame({ frame: 'command', id, type, payload, at });
      return id;
    },
    join(req) {
      const id = uuid(opts.randomBytes);
      sendFrame('profileId' in req ? { frame: 'join', id, profileId: req.profileId } : { frame: 'join', id, newProfile: req.newProfile });
      return id;
    },
    pair(code) {
      pairCode = code;
      reconnectNow();
    },
    requestPair: () => sendFrame({ frame: 'pairRequest' }),
    decidePair: (requestId, allow) => sendFrame({ frame: 'pairDecision', requestId, allow }),
    close() {
      stopped = true;
      clearRetry();
      clearProbe();
      stopSampling();
      for (const fn of unhook) fn();
      const old = ws;
      ws = null;
      old?.close();
      setStatus('closed');
      listeners.clear();
    },
  };
}
