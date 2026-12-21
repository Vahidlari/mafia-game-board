// Theme C's laptop boxes (S16), measured in the page: shared by the shots run and the e2e layout test.
import type { Page } from '@playwright/test';

export type CBoxes = {
  roster: { top: number; bottom: number } | null;
  stageBottom: number | null;
  small: { size: number; text: string }[];
  outBadges: { inside: boolean; clearOfName: boolean }[];
  who: { size: number; seatSize: number } | null;
  speaking: string[];
  ringRunning: boolean;
};

/** Theme C's laptop boxes, measured in the page (also used by the shots run, which serialises this body). */
export const measureC = (page: Page): Promise<CBoxes> =>
  page.evaluate(() => {
    const r10 = (n: number) => Math.round(n * 10) / 10;
    const rect = (el: Element) => el.getBoundingClientRect();
    const strip = document.querySelector('.c-board, .c-strip, .c-end__roster');
    let roster: CBoxes['roster'] = null;
    if (strip && rect(strip).height > 0) {
      const boxes = [strip, ...strip.querySelectorAll('.c-pol')].map(rect);
      roster = { top: r10(Math.min(...boxes.map((b) => b.top))), bottom: r10(Math.max(...boxes.map((b) => b.bottom))) };
    }
    const stage = [...document.querySelectorAll('.c-day__main > *, .c-day__side > *')].map((y) => rect(y).bottom);
    const small: { size: number; text: string }[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = (n.textContent ?? '').trim();
      if (!text || !el || !el.closest('[data-layout="c"]') || el.closest('script, style, [data-latin-only]')) continue;
      const b = rect(el);
      const cs = getComputedStyle(el);
      if (b.width === 0 || b.height === 0 || cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') continue;
      const size = parseFloat(cs.fontSize);
      if (size < 20) small.push({ size, text: text.slice(0, 40) });
    }
    const outBadges = [...document.querySelectorAll('[data-out-badge]')].map((badge) => {
      const photo = badge.closest('.c-pol__photo');
      const pol = badge.closest('.c-pol');
      const name = pol?.querySelector('.c-pol__name');
      const b = rect(badge);
      const p = photo ? rect(photo) : null;
      const inside = !!p && b.left >= p.left - 0.5 && b.right <= p.right + 0.5 && b.top >= p.top - 0.5 && b.bottom <= p.bottom + 0.5;
      const nb = name ? rect(name) : null;
      const clearOfName = !nb || b.bottom <= nb.top + 0.5 || b.top >= nb.bottom - 0.5 || b.right <= nb.left + 0.5 || b.left >= nb.right - 0.5;
      return { inside, clearOfName };
    });
    const w = document.querySelector('[data-ring-who]');
    const s = document.querySelector('[data-ring-seat]');
    const who = w && s ? { size: parseFloat(getComputedStyle(w).fontSize), seatSize: parseFloat(getComputedStyle(s).fontSize) } : null;
    const speaking = [...document.querySelectorAll('[data-speaking]')].map((e) => e.getAttribute('data-player') ?? e.getAttribute('data-seat') ?? '');
    const ringRunning = !!document.querySelector('[data-ring][data-remaining-ms]:not([data-paused])');
    return { roster, stageBottom: stage.length ? r10(Math.max(...stage)) : null, small, outBadges, who, speaking, ringRunning };
  });
