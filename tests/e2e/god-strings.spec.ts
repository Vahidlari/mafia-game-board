import { expect, test } from '@playwright/test';
import { ENGINE_KEYS } from '../../src/engine/index.ts';
import { SERVER_KEYS } from '../../src/protocol/keys.ts';
import { t } from '../../src/client/shared/i18n.ts';

test('[UX14] every engine refusal, warning and registration key and every server key has Persian text in fa.json @S9', () => {
  const keys = [
    ...ENGINE_KEYS.refusal.map((k) => `refusal.${k}`),
    ...ENGINE_KEYS.warning.map((k) => `warning.${k}`),
    ...ENGINE_KEYS.registration.map((k) => `registration.${k}`),
    ...SERVER_KEYS.map((k) => `refusal.${k}`),
  ];
  for (const key of keys) expect(t(key), key).toMatch(/[\u0600-\u06FF]/);
});
