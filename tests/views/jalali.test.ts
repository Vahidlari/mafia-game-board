// UX9 (S17 decision 9): the God console's Solar Hijri dates come from our own conversion (the client uses no Intl);
// here it is checked against Node's Persian calendar, day by day.
import { expect, test } from 'vitest';
import { jalaliOf, toJalali } from '../../src/client/god/jalali.ts';
import { T0 } from '../fixtures/engine.ts';

const persian = new Intl.DateTimeFormat('en-US-u-ca-persian', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
const nodeJalali = (ms: number) => {
  const parts = Object.fromEntries(persian.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return { year: Number.parseInt(parts.year, 10), month: Number(parts.month), day: Number(parts.day) };
};

test('[UX9] the God console\'s Solar Hijri dates match Node\'s Persian calendar for every day from 2020 to 2035', () => {
  const DAY = 86_400_000;
  const from = Date.UTC(2020, 0, 1);
  const to = Date.UTC(2035, 11, 31);
  let days = 0;
  const wrong: string[] = [];
  for (let ms = from; ms <= to; ms += DAY) {
    const d = new Date(ms);
    const ours = toJalali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    const theirs = nodeJalali(ms);
    if (ours.year !== theirs.year || ours.month !== theirs.month || ours.day !== theirs.day) wrong.push(`${d.toISOString().slice(0, 10)}: ${JSON.stringify(ours)} vs ${JSON.stringify(theirs)}`);
    days += 1;
  }
  expect(wrong.slice(0, 5)).toEqual([]);
  expect(days).toBe(5844);
  // The plan's two dates: 2026-12-21 is 30 Azar 1405; T0 is 25 Dey 1405.
  expect(toJalali(2026, 12, 21)).toEqual({ year: 1405, month: 9, day: 30 });
  expect(toJalali(2027, 1, 15)).toEqual({ year: 1405, month: 10, day: 25 });
  // jalaliOf reads the local date of a time in ms; T0 falls on 15 January 2027 in every time zone from UTC-8 to UTC+14.
  expect(jalaliOf(T0)).toEqual({ year: 1405, month: 10, day: 25 });
});
