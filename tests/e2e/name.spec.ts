import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Name } from '../../src/client/shared/Name.tsx';
import { Text } from '../../src/client/shared/i18n.ts';
import { expect, test } from './fixtures.ts';

test('[UX9] Latin name Sara in a Persian sentence renders isolated in bdi data-latin=name @S2', async ({ page }) => {
  const dist = path.resolve('dist/assets');
  const css = readdirSync(dist)
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(path.join(dist, f), 'utf8'))
    .join('\n');
  const sentence = renderToStaticMarkup(createElement(Text, { k: 'player.hello', params: { name: createElement(Name, null, 'Sara') } }));
  await page.setContent(
    `<!doctype html><html lang="fa" dir="rtl" data-theme="b"><head><meta charset="utf-8"><style>${css}</style></head><body><p id="s">${sentence}</p></body></html>`,
  );
  const bdi = page.locator('#s bdi[data-latin="name"]');
  await expect(bdi).toHaveText('Sara');
  expect(await bdi.evaluate((e) => getComputedStyle(e).unicodeBidi)).toMatch(/isolate/);
  const where = await page.evaluate(() => {
    const p = document.getElementById('s') as HTMLElement;
    const b = p.querySelector('bdi') as HTMLElement;
    const before = p.firstChild as Text;
    const range = document.createRange();
    range.selectNodeContents(before);
    return { name: b.getBoundingClientRect().left, word: range.getBoundingClientRect().left };
  });
  expect(where.name).toBeLessThan(where.word);
});
