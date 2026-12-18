// The view store: one snapshot per NetEvent, read through useSyncExternalStore.
import { useSyncExternalStore } from 'react';
import type { Entry, Refusal } from '../../protocol/frames.ts';
import { connect, type Connection, type NetEvent, type Status } from './net/index.ts';

export type Snapshot = {
  status: Status;
  view: unknown;
  offsetMs: number;
  lastRefusal: (Refusal & { at: number }) | null;
  /** The last command the server accepted. */
  lastOk: { id: string; at: number } | null;
};

export type ViewStore = {
  subscribe(fn: () => void): () => void;
  getSnapshot(): Snapshot;
};

export function createViewStore(conn: Connection): ViewStore {
  let snap: Snapshot = { status: conn.status, view: conn.view, offsetMs: conn.offsetMs, lastRefusal: null, lastOk: null };
  const listeners = new Set<() => void>();
  conn.subscribe((event: NetEvent) => {
    switch (event.kind) {
      case 'status':
        snap = { ...snap, status: event.status };
        break;
      case 'view':
        snap = { ...snap, view: event.view };
        break;
      case 'clock':
        snap = { ...snap, offsetMs: event.offsetMs };
        break;
      case 'ack':
        snap = event.ack.ok
          ? { ...snap, lastOk: { id: event.ack.id, at: Date.now() } }
          : { ...snap, lastRefusal: { ...event.ack.refused, at: Date.now() } };
        break;
    }
    for (const fn of [...listeners]) fn();
  });
  return {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getSnapshot: () => snap,
  };
}

let opened: { conn: Connection; store: ViewStore } | null = null;

/** One connection per tab. */
export function useConnection(entry: Entry): { conn: Connection; snapshot: Snapshot } {
  if (!opened) {
    const conn = connect({ url: `ws://${location.host}/ws`, entry, storage: localStorage });
    opened = { conn, store: createViewStore(conn) };
  }
  const { conn, store } = opened;
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return { conn, snapshot };
}
