import { REFUSAL_KEYS } from '../../src/protocol/frames.ts';
import { formatClock, fromFaDigits, toFaDigits } from '../../src/client/shared/format.ts';
import { t } from '../../src/client/shared/i18n.ts';
import { expect, test } from '@playwright/test';

test('[UX9] toFaDigits, fromFaDigits and formatClock @S2', () => {
  expect(toFaDigits(1234567890)).toBe('۱۲۳۴۵۶۷۸۹۰');
  expect(toFaDigits('15')).toBe('۱۵');
  expect(fromFaDigits('۱۲۳۴۵۶۷۸۹۰')).toBe('1234567890');
  expect(fromFaDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
  expect(fromFaDigits('12۳')).toBe('123');
  expect(formatClock(42_000)).toBe('۰:۴۲');
  expect(formatClock(41_001)).toBe('۰:۴۲');
  expect(formatClock(60_000)).toBe('۱:۰۰');
  expect(formatClock(0)).toBe('۰:۰۰');
  expect(formatClock(-5)).toBe('۰:۰۰');
  expect(formatClock(75_000)).toBe('۱:۱۵');
});

test('[UX14] every refusal key and unpaired status has Persian text @S2', () => {
  const statuses = ['idle', 'badCode', 'pending', 'rejected', 'locked'];
  for (const key of REFUSAL_KEYS) expect(t(`refusal.${key}`)).toMatch(/[\u0600-\u06FF]/);
  for (const s of statuses) expect(t(`unpaired.${s}`)).toMatch(/[\u0600-\u06FF]/);
  expect(t('netcheck.extend', { seconds: 15 })).toContain('۱۵');
  expect(() => t('no.such.key')).toThrow();
});
