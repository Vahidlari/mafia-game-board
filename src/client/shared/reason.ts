// A reason from the engine or server (`key` + params) as a Persian sentence: role and card ids become names,
// numbers become Persian digits (in `t`).
import type { CardId, RoleId } from '../../engine/index.ts';
import { cardName, roleName } from './content.ts';
import { t } from './i18n.ts';

export type ReasonLike = { key: string; params?: Record<string, string | number> };

export function reasonText(group: 'refusal' | 'warning' | 'registration', { key, params }: ReasonLike): string {
  const out = params ? { ...params } : undefined;
  if (out && typeof out.role === 'string') out.role = roleName(out.role as RoleId);
  if (out && typeof out.card === 'string') out.card = cardName(out.card as CardId);
  return t(`${group}.${key}`, out);
}
