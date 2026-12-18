// The WebSocket gateway (A3, A4): binds each socket's audience from its token, takes commands from God
// only, answers duplicates from stored acks, refuses stale steps, and sends each socket its full view
// only when it changed. Views come only from the room's `viewFor` or the gateway's own unpaired view.
import { createHash } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  CLOSE_PROTOCOL,
  MAX_PAYLOAD,
  type Ack,
  type ClientFrame,
  type Entry,
  type HelloFrame,
  type JoinFrame,
  type ServerFrame,
  type UnpairedStatus,
  type UnpairedView,
} from '../../protocol/frames.ts';
import { parseClientFrame } from '../../protocol/schemas.ts';
import type { Sessions } from '../sessions/sessions.ts';
import { createHeartbeat, type Heartbeat } from './heartbeat.ts';
import type { Audience, Room, RoomCtx } from './room.ts';

type Binding = Audience | { kind: 'unpaired'; status: UnpairedStatus; requestId: string | null };

type Client = {
  ws: WebSocket;
  binding: Binding | null;
  /** The session token this socket holds (God or player), to name the God actor and re-check player claims. */
  token: string | null;
  v: number;
  lastJson: string | null;
};

export type GatewayEvent = 'godPaired' | 'codeLocked';

export type GatewayDeps = {
  room: Room;
  sessions: Sessions;
  now: () => number;
  /** Called after anything that may change the room's state (commands), to re-arm timers. */
  onRoomChange?: () => void;
  onEvent?: (event: GatewayEvent) => void;
  heartbeatMs?: number;
};

export type Gateway = {
  handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer): void;
  /** Sends every socket its view if it changed. */
  refresh(): void;
  godConnected(): boolean;
  close(): void;
};

export function createGateway(deps: GatewayDeps): Gateway {
  const { room, sessions, now } = deps;
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_PAYLOAD });
  const clients = new Set<Client>();
  const heartbeat: Heartbeat = createHeartbeat({
    setInterval: (fn, ms) => setInterval(fn, ms),
    clearInterval: (h) => clearInterval(h as ReturnType<typeof setInterval>),
    intervalMs: deps.heartbeatMs,
  });

  const send = (c: Client, frame: ServerFrame) => {
    if (c.ws.readyState === c.ws.OPEN) c.ws.send(JSON.stringify(frame));
  };

  const ctx = (): RoomCtx => {
    const connected = { god: 0, player: 0, public: 0 };
    for (const c of clients) {
      const kind = c.binding?.kind;
      if (kind === 'god' || kind === 'player' || kind === 'public') connected[kind] += 1;
    }
    return { connected, pairRequests: sessions.requests(), claimed: sessions.claimed() };
  };

  /** A player whose token was revoked (claim released, game closed or replaced) goes back to the join view. */
  const recheckPlayers = () => {
    for (const c of clients) {
      const b = c.binding;
      if (b?.kind !== 'player' || b.playerId === null) continue;
      const audience = c.token ? sessions.audienceOf(c.token) : null;
      if (audience?.kind === 'player' && audience.playerId === b.playerId) continue;
      c.binding = { kind: 'player', playerId: null };
      c.token = null;
      send(c, { frame: 'session', token: null });
    }
  };

  const viewOf = (binding: Binding, context: RoomCtx): unknown => {
    if (binding.kind === 'unpaired') {
      const view: UnpairedView = { kind: 'unpaired', status: binding.status };
      return view;
    }
    return room.viewFor(binding, context);
  };

  const refresh = () => {
    recheckPlayers();
    const context = ctx();
    for (const c of clients) {
      if (!c.binding) continue;
      const json = JSON.stringify(viewOf(c.binding, context));
      if (json === c.lastJson) continue;
      c.lastJson = json;
      c.v += 1;
      // The view is spliced in as already-serialized JSON so the compared text is exactly what is sent.
      if (c.ws.readyState === c.ws.OPEN) {
        c.ws.send(`{"frame":"view","v":${c.v},"view":${json},"serverNow":${now()}}`);
      }
    }
  };

  const reject = (c: Client) => c.ws.close(CLOSE_PROTOCOL);

  const unpairedStatus = (): UnpairedStatus => (sessions.locked ? 'locked' : 'idle');

  const bindByEntry = (c: Client, entry: Entry, pairCode: string | undefined) => {
    if (entry === 'screen') {
      c.binding = { kind: 'public' };
      return;
    }
    if (entry === 'player') {
      c.binding = { kind: 'player', playerId: null };
      return;
    }
    if (pairCode === undefined) {
      c.binding = { kind: 'unpaired', status: unpairedStatus(), requestId: null };
      return;
    }
    const result = sessions.tryCode(pairCode);
    if (result.kind === 'paired') {
      send(c, { frame: 'session', token: result.token });
      c.binding = { kind: 'god' };
      c.token = result.token;
      deps.onEvent?.('godPaired');
      return;
    }
    if (result.kind === 'locked' && result.justLocked) deps.onEvent?.('codeLocked');
    c.binding = { kind: 'unpaired', status: result.kind === 'locked' ? 'locked' : 'badCode', requestId: null };
  };

  const onHello = (c: Client, hello: HelloFrame) => {
    if (hello.token !== undefined) {
      const audience = sessions.audienceOf(hello.token);
      if (audience) {
        c.binding = audience.kind === 'god' ? { kind: 'god' } : { kind: 'player', playerId: audience.playerId };
        c.token = hello.token;
      } else {
        send(c, { frame: 'session', token: null });
      }
    }
    if (!c.binding) bindByEntry(c, hello.entry, hello.pairCode);
    refresh();
  };

  const onCommand = (c: Client, frame: Extract<ClientFrame, { frame: 'command' }>) => {
    const ackFrame = (ack: Ack) => send(c, { frame: 'ack', ...ack });
    if (c.binding?.kind !== 'god') {
      ackFrame({ id: frame.id, ok: false, refused: { key: 'notAllowed' } });
      return;
    }
    const stored = room.storedAck(frame.id);
    if (stored) {
      ackFrame(stored);
      return;
    }
    if (frame.at !== room.stepKey()) {
      ackFrame({ id: frame.id, ok: false, refused: { key: 'stale' } });
      return;
    }
    const actor = `god:${createHash('sha256').update(c.token ?? '').digest('hex').slice(0, 8)}`;
    const ack = room.handle({ id: frame.id, type: frame.type, payload: frame.payload, at: frame.at }, { now: now() }, actor);
    ackFrame(ack);
    deps.onRoomChange?.();
    refresh();
  };

  const onJoin = (c: Client, frame: JoinFrame) => {
    const b = c.binding;
    if (b?.kind !== 'player') {
      send(c, { frame: 'ack', id: frame.id, ok: false, refused: { key: 'notAllowed' } });
      return;
    }
    const result = room.join(frame, { now: now() }, { current: b.playerId, claimed: sessions.claimed() });
    if (result.playerId !== undefined) {
      const token = sessions.issuePlayerToken(result.playerId);
      c.token = token;
      c.binding = { kind: 'player', playerId: result.playerId };
      send(c, { frame: 'session', token });
    }
    send(c, { frame: 'ack', ...result.ack });
    deps.onRoomChange?.();
    refresh();
  };

  const onPairRequest = (c: Client) => {
    const b = c.binding;
    if (b?.kind !== 'unpaired' || b.requestId !== null) return;
    const request = sessions.addRequest(now());
    c.binding = { kind: 'unpaired', status: 'pending', requestId: request.requestId };
    refresh();
  };

  const onPairDecision = (c: Client, requestId: string, allow: boolean) => {
    if (c.binding?.kind !== 'god' || !sessions.hasRequest(requestId)) return;
    sessions.dropRequest(requestId);
    const asker = [...clients].find((x) => x.binding?.kind === 'unpaired' && x.binding.requestId === requestId);
    if (asker) {
      if (allow) {
        const token = sessions.issueGodToken();
        send(asker, { frame: 'session', token });
        asker.binding = { kind: 'god' };
        asker.token = token;
        deps.onEvent?.('godPaired');
      } else {
        asker.binding = { kind: 'unpaired', status: 'rejected', requestId: null };
      }
    }
    refresh();
  };

  const onMessage = (c: Client, text: string) => {
    const frame = parseClientFrame(text);
    if (!frame) return reject(c);
    if (!c.binding) {
      if (frame.frame !== 'hello') return reject(c);
      return onHello(c, frame);
    }
    switch (frame.frame) {
      case 'hello':
        return reject(c);
      case 'command':
        return onCommand(c, frame);
      case 'join':
        return onJoin(c, frame);
      case 'pairRequest':
        return onPairRequest(c);
      case 'pairDecision':
        return onPairDecision(c, frame.requestId, frame.allow);
      case 'ping':
        return send(c, { frame: 'pong', t0: frame.t0, serverNow: now() });
    }
  };

  wss.on('connection', (ws: WebSocket) => {
    const c: Client = { ws, binding: null, token: null, v: 0, lastJson: null };
    clients.add(c);
    heartbeat.track(ws);
    ws.on('message', (data, isBinary) => {
      if (isBinary) return reject(c);
      onMessage(c, Buffer.isBuffer(data) ? data.toString('utf8') : Buffer.concat(data as Buffer[]).toString('utf8'));
    });
    ws.on('error', () => ws.terminate());
    ws.on('close', () => {
      clients.delete(c);
      heartbeat.untrack(ws);
      if (c.binding?.kind === 'unpaired' && c.binding.requestId !== null) sessions.dropRequest(c.binding.requestId);
      refresh();
    });
  });

  return {
    handleUpgrade(req, socket, head) {
      const path = (req.url ?? '').split('?')[0];
      if (path !== '/ws') {
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    },
    refresh,
    godConnected: () => [...clients].some((c) => c.binding?.kind === 'god'),
    close() {
      heartbeat.stop();
      for (const c of clients) c.ws.terminate();
      clients.clear();
      wss.close();
    },
  };
}
