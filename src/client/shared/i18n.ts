// `t(key, params)` over fa.json. Number params become Persian digits; string params pass untouched.
import { createElement, Fragment, type ReactNode } from 'react';
import fa from '../fa.json' with { type: 'json' };
import { toFaDigits } from './format.ts';

type Param = string | number;
type NodeParam = Param | ReactNode;

const lookup = (key: string): string | null => {
  let cur: unknown = fa;
  for (const part of key.split('.')) {
    if (cur === null || typeof cur !== 'object') return null;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === 'string' ? cur : null;
};

const missing = (key: string): string => {
  if (import.meta.env?.PROD) return key;
  throw new Error(`missing string: ${key}`);
};

export function t(key: string, params?: Record<string, Param>): string {
  const text = lookup(key) ?? missing(key);
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const v = params[name];
    if (v === undefined) return whole;
    return typeof v === 'number' ? toFaDigits(v) : v;
  });
}

/** Like `t`, but a param may be a React node (a player name in a `bdi`). */
export function Text(props: { k: string; params?: Record<string, NodeParam> }): ReactNode {
  const text = lookup(props.k) ?? missing(props.k);
  const parts = text.split(/(\{\w+\})/);
  const out = parts.map((part, i) => {
    const m = /^\{(\w+)\}$/.exec(part);
    if (!m) return part;
    const v = props.params?.[m[1]];
    if (v === undefined) return part;
    const shown = typeof v === 'number' ? toFaDigits(v) : v;
    return createElement(Fragment, { key: i }, shown);
  });
  return createElement(Fragment, null, ...out);
}
