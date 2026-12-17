// Persian digits for every number on screen (UX9). No Intl: the digits are mapped by hand.
const FA = '۰۱۲۳۴۵۶۷۸۹';

export function toFaDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => FA[Number(d)]);
}

/** Persian and Arabic-Indic digits to ASCII (the code box on a Persian keyboard). */
export function fromFaDigits(text: string): string {
  return text
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** m:ss in Persian digits; seconds are rounded up so the clock never shows 0:00 while time is left. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return toFaDigits(`${m}:${String(s).padStart(2, '0')}`);
}
