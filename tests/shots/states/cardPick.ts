// S25: God records the paper last-move card.
//   god-phone-day-card-pick          all six cards, in B, `-a` and `-c`
//   god-phone-day-card-pick-left     day 2, Final Shot switched off and Green Path recorded: four cards, in B
import type { Page } from '@playwright/test';
import type { S25FixtureName } from '../../fixtures/games/build.ts';
import type { Ctx, State, ThemeOf } from '../ctx.ts';

const FONTS: Record<ThemeOf, string[] | undefined> = { a: ['20px Lalezar'], b: undefined, c: ['700 20px "Markazi Text"'] };

const pickState = (name: string, fixture: S25FixtureName, theme: ThemeOf): State => ({
  view: 'god',
  size: 'phone',
  state: theme === 'b' ? name : `${name}-${theme}`,
  ...(FONTS[theme] ? { fonts: FONTS[theme] } : {}),
  async setup(ctx: Ctx) {
    ctx.theme = theme;
    await ctx.startGame(fixture);
    const page = await ctx.open('god', 'phone', { god: true });
    await page.waitForSelector('[data-screen="day"] [data-card-picker]');
    return page;
  },
});

export const cardPickStates: State[] = [
  pickState('day-card-pick', 'cardPick', 'b'),
  pickState('day-card-pick', 'cardPick', 'a'),
  pickState('day-card-pick', 'cardPick', 'c'),
  pickState('day-card-pick-left', 'cardPickLeft', 'b'),
];

export const isS25 = (s: State): boolean => cardPickStates.includes(s);

export type CardBox = { id: string; top: number; bottom: number; left: number; right: number; width: number; height: number; name: string; textPx: number };

/** What layout-s25.json records: the cards in order with their boxes, the viewport and any sideways scroll. */
export const measureCardPick = (page: Page): Promise<{ viewport: { width: number; height: number }; cards: CardBox[]; smallestText: number; allInside: boolean; cut: string[]; scrollX: boolean }> =>
  page.evaluate(() => {
    const r1 = (x: number) => Math.round(x * 10) / 10;
    const cut: string[] = [];
    // The bottom bar covers the end of the page: a card under it is not visible.
    const bar = document.querySelector('.god-actions')?.getBoundingClientRect();
    const floor = bar && bar.height > 0 ? Math.min(innerHeight, bar.top) : innerHeight;
    const cards = [...document.querySelectorAll<HTMLElement>('[data-card-picker] [data-card-pick]')].map((b) => {
      const r = b.getBoundingClientRect();
      const label = b.querySelector('.card-art__name') as HTMLElement;
      const l = label.getBoundingClientRect();
      if (label.scrollWidth > label.clientWidth + 1 || l.left < r.left || l.right > r.right || l.bottom > r.bottom) cut.push(b.dataset.cardPick ?? '');
      return { id: b.dataset.cardPick ?? '', top: r1(r.top), bottom: r1(r.bottom), left: r1(r.left), right: r1(r.right), width: r1(r.width), height: r1(r.height), name: (label.textContent ?? '').trim(), textPx: parseFloat(getComputedStyle(label).fontSize) };
    });
    // Every text of the panel (the narrator line and the prompt too).
    const sizes: number[] = [];
    const panel = document.querySelector('.card-panel') as HTMLElement;
    const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if ((n.textContent ?? '').trim() && n.parentElement) sizes.push(parseFloat(getComputedStyle(n.parentElement).fontSize));
    return {
      viewport: { width: innerWidth, height: innerHeight },
      cards,
      smallestText: Math.min(...sizes),
      allInside: cards.every((c) => c.top >= 0 && c.left >= 0 && c.right <= innerWidth && c.bottom <= floor),
      cut,
      scrollX: document.documentElement.scrollWidth > innerWidth,
    };
  });
