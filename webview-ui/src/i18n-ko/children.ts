import { Fragment } from 'react';

import { isKorean, lookup, tr } from './translate.js';

const TEXT_PROPS = ['title', 'aria-label', 'aria-description', 'placeholder', 'alt'] as const;
/** Never the UI's own words: code, styles and what the user types. */
const SKIP = new Set(['style', 'script', 'textarea']);

const isText = (child: unknown): child is string | number =>
  typeof child === 'string' || typeof child === 'number';
const isEmpty = (child: unknown) =>
  child === null || child === undefined || typeof child === 'boolean';

/** The whole text with its elements as `<n/>`, so that Korean can reorder them. */
function translateWhole(children: readonly unknown[]): unknown[] | null {
  const elements: unknown[] = [];
  let text = '';
  for (const child of children) {
    if (isText(child)) text += child;
    else if (!isEmpty(child)) text += `<${elements.push(child) - 1}/>`;
  }
  const found = lookup(text.trim());
  if (found === null) return null;
  // Every element must survive; a translation that lost one is not used.
  if (elements.some((_, i) => !found.includes(`<${i}/>`))) return null;
  return found
    .split(/(<\d+\/>)/)
    .filter((part) => part !== '')
    .map((part) => {
      const token = /^<(\d+)\/>$/.exec(part);
      return token ? elements[Number(token[1])] : part;
    });
}

function translateList(children: readonly unknown[]): readonly unknown[] {
  if (!children.some((child) => isText(child) || Array.isArray(child))) return children;
  if (children.some(isText)) {
    const whole = translateWhole(children);
    if (whole) return whole;
  }
  // Piece by piece. Positions are kept, so React keeps every element's state.
  return children.map((child) => {
    if (typeof child === 'string') return tr(child);
    return Array.isArray(child) ? translateList(child) : child;
  });
}

/** The props of a DOM element (or fragment) with its words in Korean. */
export function translateProps(type: unknown, props: unknown): unknown {
  if (!isKorean || props === null || typeof props !== 'object') return props;
  if (type !== Fragment && (typeof type !== 'string' || SKIP.has(type))) return props;
  const source = props as Record<string, unknown>;
  // What the user (or an agent) wrote: titles, names, branches, messages.
  if (source.translate === 'no') return props;
  let next: Record<string, unknown> | null = null;
  const set = (key: string, value: unknown) => {
    if (value !== source[key]) (next ??= { ...source })[key] = value;
  };
  for (const key of TEXT_PROPS) {
    const value = source[key];
    if (typeof value === 'string') set(key, tr(value));
  }
  const { children } = source;
  if (typeof children === 'string') set('children', tr(children));
  else if (Array.isArray(children)) set('children', translateList(children));
  return next ?? props;
}
