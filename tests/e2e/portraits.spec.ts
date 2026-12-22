// Role portraits (S24): a phone loads only its own role's portrait, after the deal; the laptop never loads one; God's
// show-role sheet loads only the picked player's, on the pick; the held card shows it in the theme's frame with the
// emblem seal and the name; a portrait that cannot load leaves the emblem in a frame of the same size; the card fits a
// 360 x 640 phone; the portrait adds no motion of its own.
import type { Page } from '@playwright/test';
import { roles } from './s10-helpers.ts';
import { test as base } from './fixtures.ts';
import { builtPortraits, dealtGame, expect, finish, holdCard, holderOf, logging, phoneOf, roleOfPlayer, THEMES, toDay } from './s24-helpers.ts';

const test = base;
test.use({ room: 'game' });

const SMALL = ['godfather', 'doctor', 'detective'];
const own = (log: string[]) => [...new Set(log)];

test('[SECRECY:player] a phone requests no role portrait before the deal, then only its own role\'s portrait, and at rest its page holds no portrait address @S24', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  builtPortraits();
  const node = await nodeGod(await godConsole());
  const ids = await dealtGame(node, 'b', 6, SMALL, false);
  const seen: { log: string[] }[] = ids.map(() => ({ log: [] }));
  const phones: Page[] = [];
  for (const [i, id] of ids.entries()) phones.push(await phoneOf(device, srv, id, logging(seen[i])));
  for (const p of phones) await expect(p.locator('[data-screen]').first()).toBeVisible();
  await phones[0].waitForTimeout(500);
  for (const s of seen) expect(s.log, 'before the deal').toEqual([]);
  await node.send('deal');
  const roleList = ids.map((id) => roleOfPlayer(node, id));
  expect(new Set(roleList).size, 'different roles').toBeGreaterThan(3);
  expect(roleList.some((r) => ['godfather', 'drLecter', 'simpleMafia', 'joker'].includes(r)), 'a mafia role').toBe(true);
  for (const [i, p] of phones.entries()) {
    await expect(p.locator('[data-role-card][data-portrait-ready]')).toHaveCount(1);
    await holdCard(p);
    await expect(p.locator('[data-role-face] .role-portrait img')).toBeVisible();
    await p.mouse.up();
    await expect(p.locator('[data-role-face]')).toHaveCount(0);
    expect(await p.evaluate(() => document.documentElement.innerHTML.includes('.webp')), 'at rest the page holds no portrait address').toBe(false);
    await p.reload();
    await expect(p.locator('[data-role-card][data-portrait-ready]')).toHaveCount(1);
    expect(own(seen[i].log), `phone ${i}`).toEqual([roleList[i]]);
  }
});

test('[SECRECY:player] with paper cards a phone requests no role portrait until the introduction night ends, then only its own @S24', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(120_000);
  builtPortraits();
  const node = await nodeGod(await godConsole());
  const ids = await dealtGame(node, 'b', 6, SMALL, true, { dealing: 'manual' });
  const seen = { log: [] as string[] };
  const phone = await phoneOf(device, srv, ids[0], logging(seen));
  await expect(phone.locator('[data-role-card]')).toBeVisible();
  await node.send('startNight');
  const list = node.view().game?.settings.roleList ?? [];
  for (const [i, id] of ids.entries()) await node.send('registerRole', { playerId: id, roleId: list[i] ?? 'simpleCitizen' });
  const steps = node.view().game?.night?.steps.length ?? 0;
  for (let i = 0; i < steps; i++) await node.send('advanceStep');
  await phone.waitForTimeout(600);
  expect(seen.log, 'before the introduction night ends').toEqual([]);
  await node.send('startDay', { startSeat: 1 });
  const mine = roleOfPlayer(node, ids[0]);
  await expect(phone.locator('[data-role-card][data-portrait-ready]')).toHaveCount(1);
  await holdCard(phone);
  await expect(phone.locator('[data-role-face] .role-portrait img')).toBeVisible();
  await phone.mouse.up();
  expect(own(seen.log)).toEqual([mine]);
});

for (const theme of THEMES) {
  test(`[SECRECY:public] in theme ${theme} the laptop requests no role portrait from the lobby through the night, the day, the end and the revealed recap @S24`, async ({ godConsole, nodeGod, device }) => {
    test.setTimeout(150_000);
    builtPortraits();
    const node = await nodeGod(await godConsole());
    const seen = { log: [] as string[] };
    const screen = await device('/screen', logging(seen));
    await screen.setViewportSize({ width: 1280, height: 720 });
    await toDay(node, 8, SMALL, {}, 1, async () => {
      await node.send('changeTheme', { theme });
    });
    await expect(screen.locator('html')).toHaveAttribute('data-theme', theme);
    await screen.waitForTimeout(500);
    await finish(node);
    await expect(screen.locator('[data-screen="end"]')).toBeVisible();
    await node.send('revealRecap');
    await screen.keyboard.press('Space');
    await expect(screen.locator('[data-screen="recap"]')).toBeVisible();
    await screen.waitForTimeout(500);
    expect(seen.log).toEqual([]);
  });
}

for (const theme of THEMES) {
  test(`[UX8] in theme ${theme} God's show-role sheet requests only the picked player's portrait, on the pick, and shows it in the theme frame with the emblem seal only while held @S24`, async ({ nodeGod, device, srv }) => {
    test.setTimeout(90_000);
    builtPortraits();
    // The request log starts before the God page loads, so a load-time request cannot be missed.
    const seen = { log: [] as string[] };
    const god = await device(`/god#pair=${srv.code()}`, logging(seen));
    await expect(god.locator('[data-view="game"]')).toBeVisible();
    const log = seen.log;
    const node = await nodeGod(god);
    const ids = await dealtGame(node, theme, 6, SMALL);
    await expect(god.locator('[data-screen="dealt"]')).toBeVisible();
    await god.waitForTimeout(400);
    expect(log, 'after the deal, before the pick').toEqual([]);
    await god.locator('.menu-btn').click();
    await god.locator('[data-action="show-role"]').click();
    await god.waitForTimeout(300);
    expect(log, 'on the pick list').toEqual([]);
    const id = ids[2];
    const role = roleOfPlayer(node, id);
    await god.locator(`[data-pick="${id}"]`).click();
    await expect(god.locator('[data-screen="showrole"]')).toBeVisible();
    await expect.poll(() => own(log)).toEqual([role]);
    await expect(god.locator('[data-screen="showrole"] .role-portrait')).toHaveCount(0);
    const card = god.locator('.show-card');
    await card.hover();
    await god.mouse.down();
    const frame = god.locator(`.show-card .role-portrait--${theme}`);
    await expect(frame.locator('img')).toBeVisible();
    await expect(god.locator('.show-card .emblem__mask')).toHaveCount(1);
    await expect(god.locator('.show-card .emblem__mask')).toBeVisible();
    expect(await god.locator('.show-card .emblem__mask').evaluate((el: HTMLElement) => el.offsetWidth)).toBeGreaterThanOrEqual(40);
    await expect(card).toContainText(roles[role].name_fa);
    await god.mouse.up();
    await expect(god.locator('[data-screen="showrole"]')).toHaveCount(0);
    expect(own(log)).toEqual([role]);
  });
}

for (const theme of THEMES) {
  test(`[UX11] in theme ${theme} the held role card shows the own role's portrait in the theme frame, with the emblem seal and the role name beside it @S24`, async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(90_000);
    const node = await nodeGod(await godConsole());
    const ids = await dealtGame(node, theme, 6, SMALL);
    const id = ids[0];
    const phone = await phoneOf(device, srv, id);
    await expect(phone.locator('[data-role-card][data-portrait-ready]')).toHaveCount(1);
    await holdCard(phone);
    const face = phone.locator('[data-role-face]');
    const frame = face.locator(`.role-portrait--${theme}`);
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute('data-portrait', 'ready');
    const img = frame.locator('img');
    await expect(img).toHaveCount(1);
    await expect(img).toHaveAttribute('alt', '');
    expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(512);
    await expect(face.locator('.emblem__mask')).toHaveCount(1);
    await expect(face.locator('.emblem__mask')).toBeVisible();
    await expect(face).toContainText(roles[roleOfPlayer(node, id)].name_fa);
    await phone.waitForTimeout(450);
    // The picture's window is square, so the baked caption at the bottom is never cropped; the frame is a bigger hero on a tall phone.
    const [iw, ih] = await img.evaluate((el: HTMLImageElement) => [el.offsetWidth, el.offsetHeight]);
    expect(Math.abs(iw - ih), `image window ${iw} x ${ih}`).toBeLessThanOrEqual(1);
    const [fw, fh] = await frame.evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight]);
    expect(fw).toBe(fh);
    // A phone 780 px tall or more (Pixel 7) gets a bigger portrait than the 150 px of 360 x 640; WebKit's iPhone 13 page is 664 px tall, so only 150 is asked there.
    expect(fw, 'the portrait on a tall phone').toBeGreaterThan((phone.viewportSize()?.height ?? 0) >= 780 ? 150 : 149);
    // Theme A's vignette fades out before its bottom edge (no seam across the picture).
    if (theme === 'a') expect(await frame.evaluate((el) => { const c = getComputedStyle(el, '::after'); return c.maskImage !== 'none' || c.webkitMaskImage !== 'none'; })).toBe(true);
    await phone.mouse.up();
  });
}

for (const theme of THEMES) {
  test(`[UX11] in theme ${theme} a portrait that cannot load leaves the role's emblem in a frame of the same size and the card still shows and hides @S24`, async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(90_000);
    const node = await nodeGod(await godConsole());
    const ids = await dealtGame(node, theme, 6, SMALL);
    const id = ids[0];
    const box = async (page: Page) => {
      await holdCard(page);
      const frame = page.locator(`[data-role-face] .role-portrait--${theme}`);
      await expect(frame).toBeVisible();
      await page.waitForTimeout(450);
      const b = await frame.boundingBox();
      return { b, kind: await frame.getAttribute('data-portrait'), imgs: await frame.locator('img').count(), emblem: await frame.locator('.role-portrait__emblem').count(), page };
    };
    const good = await phoneOf(device, srv, id);
    await expect(good.locator('[data-role-card][data-portrait-ready]')).toHaveCount(1);
    const a = await box(good);
    await good.mouse.up();
    const bad = await phoneOf(device, srv, id, async (p) => {
      await p.route('**/assets/*.webp', (r) => r.abort());
    });
    await expect(bad.locator('[data-role-card]')).toBeVisible();
    await bad.waitForTimeout(600);
    const f = await box(bad);
    expect(a.kind).toBe('ready');
    expect(f.kind).toBe('fallback');
    expect(f.imgs).toBe(0);
    expect(f.emblem).toBe(1);
    // The emblem is not shown twice: the frame holds it, so the seal beside the name is hidden.
    await expect(bad.locator('[data-role-face] .emblem__mask')).toBeHidden();
    await expect(bad.locator('[data-role-face] .emblem__name')).toBeVisible();
    expect(f.b?.width).toBeCloseTo(a.b?.width ?? -1, 0);
    expect(f.b?.height).toBeCloseTo(a.b?.height ?? -1, 0);
    expect(f.b?.x).toBeCloseTo(a.b?.x ?? -1, 0);
    expect(f.b?.y).toBeCloseTo(a.b?.y ?? -1, 0);
    await bad.mouse.up();
    await expect(bad.locator('[data-role-face]')).toHaveCount(0);
  });
}

test('[UX11] the portrait is decoded before the first hold: the face shows it at once, and the frame keeps its size from rest to reveal @S24', async ({ godConsole, nodeGod, device, srv }) => {
  test.setTimeout(90_000);
  const node = await nodeGod(await godConsole());
  const ids = await dealtGame(node, 'b', 6, SMALL);
  const phone = await phoneOf(device, srv, ids[0], async (p) => {
    await p.addInitScript(() => {
      const w = window as unknown as { __first: { complete: boolean; w: number; box: number[] } | null };
      w.__first = null;
      new MutationObserver(() => {
        const img = document.querySelector('[data-role-face] .role-portrait img') as HTMLImageElement | null;
        if (img && !w.__first) {
          const r = img.closest('.role-portrait') as HTMLElement;
          w.__first = { complete: img.complete, w: img.naturalWidth, box: [r.offsetWidth, r.offsetHeight] };
        }
      }).observe(document, { subtree: true, childList: true });
    });
  });
  await expect(phone.locator('[data-role-card][data-portrait-ready]')).toHaveCount(1);
  await holdCard(phone);
  await expect(phone.locator('[data-role-face] .role-portrait img')).toBeVisible();
  const first = await phone.evaluate(() => (window as unknown as { __first: { complete: boolean; w: number; box: number[] } }).__first);
  expect(first.complete).toBe(true);
  expect(first.w).toBeGreaterThan(0);
  await phone.waitForTimeout(700);
  const later = await phone.locator('[data-role-face] .role-portrait').evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight]);
  expect(later).toEqual(first.box);
  await phone.mouse.up();
});

const longest = (pick: (r: { name_fa: string; card_fa: string }) => string): string => Object.entries(roles).sort((x, y) => pick(y[1]).length - pick(x[1]).length)[0][0];

for (const theme of THEMES) {
  test(`[UX4] in theme ${theme} at 360 × 640 the held card's face fits inside the card with all text at 15 px or more and no sideways scroll @S24`, async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(120_000);
    const node = await nodeGod(await godConsole());
    const list = [...new Set(['godfather', longest((r) => r.card_fa), longest((r) => r.name_fa)])];
    await dealtGame(node, theme, 6, list);
    for (const role of list) {
      const id = holderOf(node, role);
      const phone = await phoneOf(device, srv, id);
      await phone.setViewportSize({ width: 360, height: 640 });
      await phone.reload();
      await expect(phone.locator('[data-role-card][data-portrait-ready]')).toHaveCount(1);
      await holdCard(phone);
      await expect(phone.locator('[data-role-face] .role-portrait img')).toBeVisible();
      await phone.waitForTimeout(450);
      const m = await phone.evaluate(() => {
        const card = document.querySelector('[data-role-card]') as HTMLElement;
        const face = document.querySelector('[data-role-face]') as HTMLElement;
        const fr = face.getBoundingClientRect();
        const cr = card.getBoundingClientRect();
        const out: string[] = [];
        for (const el of face.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.width && r.height && (r.top < fr.top - 1 || r.bottom > fr.bottom + 1 || r.left < fr.left - 1 || r.right > fr.right + 1)) out.push(`${el.className} outside the face`);
        }
        const walker = document.createTreeWalker(face, NodeFilter.SHOW_TEXT);
        const small: string[] = [];
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const e = n.parentElement as HTMLElement;
          if (!(n.textContent ?? '').trim()) continue;
          const r = e.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (parseFloat(getComputedStyle(e).fontSize) < 15) small.push(`${getComputedStyle(e).fontSize} ${(n.textContent ?? '').slice(0, 20)}`);
        }
        return { out, small, faceInCard: fr.top >= cr.top - 1 && fr.bottom <= cr.bottom + 1, scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth, faceScroll: face.scrollHeight > face.clientHeight + 1, vw: innerWidth, vh: innerHeight };
      });
      const frameSize = await phone.locator('[data-role-face] .role-portrait').evaluate((el: HTMLElement) => el.offsetWidth);
      expect(frameSize, 'the portrait at 360 x 640').toBe(theme === 'b' ? 140 : 150);
      expect(m.vw).toBe(360);
      expect(m.vh).toBe(640);
      expect(m.out, role).toEqual([]);
      expect(m.small, role).toEqual([]);
      expect(m.faceInCard, role).toBe(true);
      expect(m.scrollX, role).toBe(false);
      expect(m.faceScroll, role).toBe(false);
      await phone.mouse.up();
    }
  });
}

for (const theme of THEMES) {
  test(`[UX10] in theme ${theme} the portrait adds no animation or transition of its own, with or without reduced motion @S24`, async ({ godConsole, nodeGod, device, srv }) => {
    test.setTimeout(90_000);
    const node = await nodeGod(await godConsole());
    const ids = await dealtGame(node, theme, 6, SMALL);
    for (const reduce of [false, true]) {
      const phone = await phoneOf(device, srv, ids[0]);
      if (reduce) await phone.emulateMedia({ reducedMotion: 'reduce' });
      await expect(phone.locator('[data-role-card][data-portrait-ready]')).toHaveCount(1);
      await holdCard(phone);
      await expect(phone.locator('[data-role-face] .role-portrait img')).toBeVisible();
      await phone.waitForTimeout(450);
      const m = await phone.evaluate(() => {
        const frame = document.querySelector('[data-role-face] .role-portrait') as HTMLElement;
        const mine = [frame, ...frame.querySelectorAll('*')];
        const own = document.getAnimations().filter((a) => {
          const t = (a.effect as KeyframeEffect | null)?.target as Element | null;
          return t && frame.contains(t);
        }).length;
        return {
          own,
          css: mine.map((e) => { const c = getComputedStyle(e); return `${c.animationName}|${c.transitionDuration}`; }),
        };
      });
      expect(m.own, `reduce ${reduce}`).toBe(0);
      for (const c of m.css) expect(c, `reduce ${reduce}`).toMatch(/^none\|(0s)(, 0s)*$/);
      await phone.mouse.up();
    }
  });
}
