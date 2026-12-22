// Helpers for the motion tests (S18): a sampler that records every animation a page starts, a God client that logs the
// time of each command, the scene game played by real commands, and a game room that restarts on the same port and data.
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { morningItems } from '../../src/engine/index.ts';
import { startServer, type RunningServer } from '../../src/server/app.ts';
import { NAMES } from '../fixtures/engine.ts';
import { expect, test as base, type NodeGod, type Srv } from './fixtures.ts';
import { doctorOf, livingWithout, SMALL, vote } from './s14-helpers.ts';
import { byRole, gameOf, walk } from './s11-helpers.ts';
import { expectStage } from './s13-helpers.ts';

export * from './s14-helpers.ts';
export { expect };

export type Theme = 'a' | 'b' | 'c';
export const THEMES: Theme[] = ['a', 'b', 'c'];

/** One animation the page started: when it was first seen running, its timing, what it moves and where it sits. */
export type Seen = {
  id: string;
  /** The page's Date.now() when first seen running (the same clock as the commands'). */
  at: number;
  name: string;
  props: string[];
  delay: number;
  duration: number;
  iterations: number;
  /** delay + duration x iterations, in ms. */
  endTime: number;
  target: string;
  /** Which of the scene selectors the target sits in. */
  scopes: string[];
  page: string;
  finishedAt?: number;
  cancelledAt?: number;
};

export const SCOPES = ['[data-screen="night"]', '[data-screen="morning"]', '[data-item="dead"]', '[data-outcome]', '[data-lottery] [data-card]', '[data-published-card]', '[data-screen="end"]', '[data-screen="midday"]', '[data-role-card]', '[data-role-face]', '[data-last-move]', '[data-card-back]'];

export type Motion = { seen: Seen[]; label: string };

/** Starts a rAF and timer sampler on the page (call it as the `init` of `device`). Records into `into.seen`. */
export async function watchMotion(page: Page, into: Motion): Promise<void> {
  await page.exposeFunction('__s18seen', (r: Seen) => {
    into.seen.push({ ...r, page: into.label });
  });
  await page.exposeFunction('__s18done', (id: string, at: number, how: 'finished' | 'cancelled') => {
    const r = into.seen.find((s) => s.id === id);
    if (r) {
      if (how === 'finished') r.finishedAt = at;
      else r.cancelledAt = at;
    }
  });
  await page.addInitScript((scopes: string[]) => {
    const w = window as unknown as Record<string, (...a: unknown[]) => void>;
    const known = new WeakSet<Animation>();
    const SKIP = ['offset', 'easing', 'composite', 'computedOffset'];
    const describe = (el: Element | null): string => (el ? `${el.tagName.toLowerCase()}.${String(el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean).join('.')}` : '');
    const sample = () => {
      if (typeof document.getAnimations !== 'function') return;
      for (const a of document.getAnimations()) {
        if (known.has(a)) continue;
        known.add(a);
        const state = a.playState as string;
        if (state !== 'running' && state !== 'pending') continue;
        const eff = a.effect as KeyframeEffect | null;
        const timing = eff?.getComputedTiming();
        const target = eff?.target ?? null;
        const props = new Set<string>();
        for (const k of eff?.getKeyframes() ?? []) for (const key of Object.keys(k)) if (!SKIP.includes(key)) props.add(key);
        const id = `${Math.random().toString(36).slice(2)}${Date.now()}`;
        const name = 'animationName' in a ? String((a as CSSAnimation).animationName) : 'transitionProperty' in a ? `transition:${String((a as CSSTransition).transitionProperty)}` : 'script';
        const fin = (n: number) => (Number.isFinite(n) ? n : 1e9);
        w.__s18seen({
          id,
          at: Date.now(),
          name,
          props: [...props],
          delay: fin(Number(timing?.delay ?? 0)),
          duration: fin(Number(timing?.duration ?? 0)),
          iterations: fin(Number(timing?.iterations ?? 1)),
          endTime: fin(Number(timing?.endTime ?? 0)),
          target: describe(target) + (eff?.pseudoElement ?? ''),
          scopes: scopes.filter((s) => !!target?.closest(s)),
        });
        a.finished.then(
          () => w.__s18done(id, Date.now(), 'finished'),
          () => w.__s18done(id, Date.now(), 'cancelled'),
        );
      }
    };
    const tick = () => {
      sample();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setInterval(sample, 20);
  }, SCOPES);
}

export type Cmd = { type: string; payload: unknown; at: number; tag: string | null };

/** The God client with every command logged by its send time; `tag(name)` names the next command. */
export function timed(node: NodeGod): { node: NodeGod; log: Cmd[]; tag: (name: string) => void } {
  const log: Cmd[] = [];
  let next: string | null = null;
  const send = async (type: string, payload: unknown = {}) => {
    log.push({ type, payload, at: Date.now(), tag: next });
    next = null;
    await node.send(type, payload);
  };
  const wrapped: NodeGod = {
    ...node,
    send,
    async addPlayers(n) {
      for (let i = 0; i < n; i++) await send('addPlayer', { newProfile: { name: NAMES[i], avatar: null } });
      return node.view().game?.players.map((p) => p.id) ?? [];
    },
  };
  return {
    node: wrapped,
    log,
    tag: (name) => {
      next = name;
    },
  };
}

/** The player who is voted out first in `scenes`, holds the card and sees the last-move card on the phone. */
export const drawerOf = (node: NodeGod): string => livingWithout(node, SMALL, 0);

const gap = () => new Promise<void>((resolve) => setTimeout(resolve, 1300));

/**
 * One game day by day through every laptop scene, by real commands: an elimination, the published card, the night
 * falling, the dawn, a death in the morning, a tie and the lottery flip, and the end. `tag` names the scene's command.
 */
export async function scenes(node: NodeGod, tag: (name: string) => void): Promise<void> {
  const D = drawerOf(node);
  await node.send('startSpeaker', { playerId: livingWithout(node, SMALL, 2) });
  await gap();
  await vote(node, 'accusation', { [D]: 'need' });
  await gap();
  await vote(node, 'elimination', { [D]: 'need' }, false);
  await gap();
  tag('elimination');
  await node.send('applyVote');
  await gap();
  await node.send('drawCard', { playerId: D });
  await node.send('setCardChoice', { choice: { target: doctorOf(node) } });
  tag('published');
  await node.send('publishCard');
  await gap();
  tag('night');
  await node.send('callNight');
  await gap();
  await walk(node, { mafia: livingWithout(node, SMALL, 0) });
  tag('dawn');
  await node.send('confirmNight');
  await gap();
  for (const entry of morningItems(gameOf(node))) {
    if (entry.item === 'dead') tag('morning');
    await node.send('publishMorningItem', { item: entry.item });
    await gap();
    }
  await node.send('startDay', { startSeat: 1 });
  await gap();
  const [A, B] = [livingWithout(node, SMALL, 0), livingWithout(node, SMALL, 1)];
  await vote(node, 'accusation', { [A]: 'need', [B]: 'need' });
  await gap();
  await vote(node, 'elimination', { [A]: 'need', [B]: 'need' });
  await gap();
  await expectStage(node, 'lottery');
  await node.send('shuffleLottery');
  tag('lottery');
  await node.send('pickLottery', { playerId: A, card: 1 });
  await gap();
  if (gameOf(node).published.lottery?.picks.every((p) => !p.red)) await node.send('pickLottery', { playerId: B, card: 2 });
  await gap();
  // The last mafia leaves the table: the citizens win, and God ends the game.
  await node.send('eliminate', { playerId: byRole(node, 'godfather'), cause: 'other' });
  await gap();
  tag('end');
  await node.send('endGame');
}

/** The last mafia leaves the table, so the citizens win and God can end the game. */
export async function finish(node: NodeGod): Promise<void> {
  await node.send('eliminate', { playerId: byRole(node, 'godfather'), cause: 'other' });
  await node.send('endGame');
}

/** The window every scene's animations must fit: they start within 1 s of the command and finish within 4 s. */
export const START_WITHIN = 1000;
export const END_WITHIN = 4000;
export const FINISHED_WITHIN = 4500;

/** The command a page's animation belongs to: the latest one sent before it was seen. */
export const commandOf = (log: Cmd[], seen: Seen): Cmd | null => [...log].reverse().find((c) => c.at <= seen.at + 15) ?? null;

export const MOTION_PROPS = ['transform', 'translate', 'rotate', 'scale', 'filter', 'offsetDistance', 'insetInlineStart', 'insetBlockStart', 'left', 'top', 'inlineSize', 'width', 'height', 'blockSize', 'clipPath', 'backgroundPosition'];

/** A game room that can restart on the same port and data (the game resumes). */
export type Ctl = { dataDir: string; restart(): Promise<void> };

export const test = base.extend<{ ctl: Ctl }>({
  ctl: async ({ baseURL }, use) => {
    void baseURL;
    await use({} as Ctl);
  },
  srv: async ({ ctl }, use) => {
    const tmp = await realpath(os.tmpdir());
    const dataDir = await mkdtemp(path.join(tmp, 'mafia-e2e-s18-'));
    await mkdir(path.join(dataDir, 'games'), { recursive: true });
    const lines: string[] = [];
    let server: RunningServer | null = null;
    let port = 0;
    const start = async () => {
      server = await startServer({ port, host: '127.0.0.1', dataDir, distDir: 'dist', now: Date.now, keepAwake: false, room: 'game', lanAddress: '127.0.0.1', out: (line) => lines.push(...line.split('\n')) });
      port = server.port;
    };
    const stop = async () => {
      await server?.close();
      server = null;
    };
    await start();
    ctl.dataDir = dataDir;
    ctl.restart = async () => {
      await stop();
      await start();
    };
    const codes = () => lines.map((l) => l.trim()).filter((l) => /^\d{6}$/.test(l));
    const srv: Srv = {
      get port() {
        return port;
      },
      get url() {
        return `http://127.0.0.1:${port}`;
      },
      lines,
      code: () => {
        const all = codes();
        if (!all.length) throw new Error('no pairing code printed');
        return all[all.length - 1];
      },
      get server() {
        if (!server) throw new Error('server not running');
        return server;
      },
    };
    await use(srv);
    await stop();
    await rm(dataDir, { recursive: true, force: true });
  },
});

export { byRole, doctorOf, SMALL };
