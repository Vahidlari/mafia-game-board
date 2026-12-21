// The recorder of the review run (S21): four filmed pages (God's phone, two player phones, the laptop), stills at each
// stage and a run.json that the review page reads. The server runs with a fixed seed so both themes deal the same.
import { mkdir, mkdtemp, readdir, realpath, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { devices, expect, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from '@playwright/test';
import { startServer } from '../../src/server/app.ts';
import { seeded } from '../fixtures/engine.ts';
import { test as e2e, type Srv } from '../e2e/fixtures.ts';
import { recordText } from '../e2e/s10-helpers.ts';
import { STAGES, type RunJson, type ScreenId, type StageId } from './stages.ts';

export const SEED = 21;
export const OUT = path.resolve(process.env.REVIEW_OUT ?? 'build/review');
const PAUSE_MS = Number(process.env.REVIEW_PAUSE_MS ?? 2000);
const FPS = Number(process.env.REVIEW_FPS ?? 25);

const PIXEL = devices['Pixel 7'];
const PHONE = { width: 390, height: 844 };
const LAPTOP = { width: 1280, height: 720 };
const LAPTOP_VIDEO = { width: 800, height: 450 };

type Recorded = { id: ScreenId; page: Page; context: BrowserContext; startMs: number };

export type Rec = {
  god: Page;
  phones: [Page, Page];
  screen: Page;
  /** Opens the laptop and the two phones (the game exists by now). */
  openOthers(): Promise<void>;
  /** Waits for `ready` (the checks that the stage's screen is shown), pauses, then saves a still of every page. */
  stage(id: StageId, ready?: () => Promise<void>): Promise<void>;
  /** Closes the contexts, saves the four videos and run.json. */
  finish(players: Record<'phone-1' | 'phone-2', string>): Promise<void>;
};

export const test = e2e.extend<{ srv: Srv }>({
  // eslint-disable-next-line no-empty-pattern
  srv: async ({}, use) => {
    const tmp = await realpath(os.tmpdir());
    const dataDir = await mkdtemp(path.join(tmp, 'mafia-review-'));
    const lines: string[] = [];
    const server = await startServer({
      port: 0,
      host: '127.0.0.1',
      dataDir,
      distDir: 'dist',
      now: Date.now,
      keepAwake: false,
      room: 'game',
      random: seeded(SEED),
      lanAddress: '127.0.0.1',
      out: (line) => lines.push(...line.split('\n')),
    });
    await use({
      port: server.port,
      url: `http://127.0.0.1:${server.port}`,
      lines,
      code: () => {
        const all = lines.map((l) => l.trim()).filter((l) => /^\d{6}$/.test(l));
        if (!all.length) throw new Error('no pairing code printed');
        return all[all.length - 1];
      },
      server,
    });
    await server.close();
    await rm(dataDir, { recursive: true, force: true });
  },
});

/** Opens God's page (paired) and returns the recorder; the other three pages open with `openOthers`. */
export async function screens(browser: Browser, srv: Srv, theme: 'a' | 'b'): Promise<Rec> {
  const dir = path.join(OUT, theme);
  await rm(dir, { recursive: true, force: true });
  await mkdir(path.join(dir, 'videos'), { recursive: true });
  await mkdir(path.join(dir, 'stills'), { recursive: true });
  const tmpVideos = await mkdtemp(path.join(await realpath(os.tmpdir()), 'mafia-review-video-'));
  const startedAt = Date.now();
  const recs: Recorded[] = [];
  const stages: RunJson['stages'] = [];

  const open = async (id: ScreenId, route: string, secret: boolean): Promise<Page> => {
    const laptop = id === 'screen';
    const options: BrowserContextOptions = laptop
      ? { viewport: LAPTOP, deviceScaleFactor: 1, locale: 'fa-IR' }
      : { ...PIXEL, viewport: PHONE, screen: PHONE, deviceScaleFactor: 2 };
    const size = laptop ? LAPTOP_VIDEO : PHONE;
    const context = await browser.newContext({ ...options, recordVideo: { dir: tmpVideos, size, fps: FPS } as BrowserContextOptions['recordVideo'] });
    const startMs = Date.now();
    const page = await context.newPage();
    if (secret) await recordText(page);
    await page.goto(`${srv.url}${route}`);
    recs.push({ id, page, context, startMs });
    return page;
  };

  const god = await open('god', `/god#pair=${srv.code()}`, false);
  await expect(god.locator('[data-view="game"]')).toBeVisible();
  const pages: { screen?: Page; phones: Page[] } = { phones: [] };

  const rec: Rec = {
    god,
    get phones() {
      return pages.phones as [Page, Page];
    },
    get screen() {
      return pages.screen as Page;
    },
    async openOthers() {
      pages.screen = await open('screen', '/screen', true);
      pages.phones.push(await open('phone-1', '/', true));
      pages.phones.push(await open('phone-2', '/', true));
    },
    async stage(id, ready) {
      await ready?.();
      const atMs = Date.now();
      await god.waitForTimeout(PAUSE_MS);
      const nn = String(STAGES.indexOf(id) + 1).padStart(2, '0');
      await Promise.all(recs.map((r) => r.page.screenshot({ path: path.join(dir, 'stills', `${nn}-${id}-${r.id}.jpg`), type: 'jpeg', quality: 70 })));
      stages.push({ id, atMs });
    },
    async finish(players) {
      for (const r of recs) await r.context.close();
      const order: ScreenId[] = ['god', 'phone-1', 'phone-2', 'screen'];
      const files: RunJson['screens'] = [];
      for (const id of order) {
        const r = recs.find((x) => x.id === id) as Recorded;
        const video = `videos/${id}.webm`;
        await r.page.video()?.saveAs(path.join(dir, video));
        expect((await stat(path.join(dir, video))).size, `video ${id} is not empty`).toBeGreaterThan(0);
        files.push({ id, video, startMs: r.startMs });
      }
      const run: RunJson = { theme, seed: SEED, startedAt, players, screens: files, stages };
      await writeFile(path.join(dir, 'run.json'), `${JSON.stringify(run, null, 2)}\n`);
      for (const f of await readdir(path.join(dir, 'stills'))) {
        expect((await stat(path.join(dir, 'stills', f))).size, `still ${f} is not empty`).toBeGreaterThan(0);
      }
      await rm(tmpVideos, { recursive: true, force: true });
    },
  };
  return rec;
}
