/**
 * Korean for the whole UI without touching the components: jsx-runtime.ts hands
 * every text that reaches the DOM to `tr`, which looks it up by its English
 * source. Upstream merges therefore stay (almost) conflict-free; a text whose
 * English changed simply shows in English until messages/ has it.
 *
 * Keys are the English source. `{0}`, `{1}`… stand for interpolated values and
 * `<0/>`, `<1/>`… for elements inside the text; the Korean may reorder them.
 * `{0!}` in the Korean means "translate that value too".
 */
import { messages } from './messages/index.js';

/** A Hangul letter is about twice as wide as a Latin one: how many fit where. */
export const KOREAN_LETTER_BUDGET = 0.55;

const STORAGE_KEY = 'pixel-agents-ko.lang';
const MAX_CACHE = 5000;
const MAX_LENGTH = 1200;

function readKorean(): boolean {
  try {
    const asked = new URLSearchParams(globalThis.location?.search ?? '').get('lang');
    if (asked === 'ko' || asked === 'en') localStorage.setItem(STORAGE_KEY, asked);
    return (asked ?? localStorage.getItem(STORAGE_KEY)) !== 'en';
  } catch {
    return true;
  }
}

/** Korean unless this browser once opened the office with `?lang=en`. */
export const isKorean = readKorean();

interface Pattern {
  regex: RegExp;
  /** The token (`{0}`, `<0/>`) each capture group stands for. */
  tokens: string[];
  korean: string;
  /** Letters outside the tokens: the more specific pattern is tried first. */
  weight: number;
}

const TOKEN = /\{\d+\}|<\d+\/>/g;
const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const exact = new Map<string, string>();
const patterns: Pattern[] = [];
for (const [english, korean] of Object.entries(messages)) {
  exact.set(english, korean);
  const tokens = english.match(TOKEN);
  if (!tokens) continue;
  const parts = english.split(TOKEN);
  const source = parts
    .map((part, i) => {
      const token = tokens[i];
      if (token === undefined) return escapeRegex(part);
      return escapeRegex(part) + (token.startsWith('<') ? '(<\\d+/>)' : '([\\s\\S]*?)');
    })
    .join('');
  const weight = parts.join('').replace(/[^A-Za-z]/g, '').length;
  if (weight >= 2) patterns.push({ regex: new RegExp(`^${source}$`), tokens, korean, weight });
}
patterns.sort((a, b) => b.weight - a.weight);

const cache = new Map<string, string | null>();

function fill(pattern: Pattern, values: string[]): string {
  return pattern.korean.replace(
    /\{(\d+)(!?)\}|<\d+\/>/g,
    (token, index?: string, deep?: string) => {
      const at = pattern.tokens.indexOf(index === undefined ? token : `{${index}}`);
      const value = values[at] ?? '';
      return deep ? tr(value) : value;
    },
  );
}

function find(text: string): string | null {
  const known = exact.get(text);
  if (known !== undefined) return known;
  // The server joins several problems with "; ".
  if (text.includes('; ')) {
    const parts = text.split('; ').map(lookup);
    if (parts.every((part) => part !== null)) return parts.join('; ');
  }
  for (const pattern of patterns) {
    const match = pattern.regex.exec(text);
    if (match) return fill(pattern, match.slice(1));
  }
  return null;
}

/** The Korean for `text` (without outer spaces), or null when there is none. */
export function lookup(text: string): string | null {
  if (!isKorean || text.length > MAX_LENGTH || !/[A-Za-z]{2}/.test(text)) return null;
  const cached = cache.get(text);
  if (cached !== undefined) return cached;
  const found = find(text);
  if (cache.size >= MAX_CACHE) cache.clear();
  cache.set(text, found);
  return found;
}

/** `text` in Korean, or unchanged when there is none. Outer spaces are kept. */
export function tr(text: string): string {
  const core = text.trim();
  const found = core === '' ? null : lookup(core);
  return found === null ? text : text.replace(core, () => found);
}

/** For the few places that write to the page without JSX. */
export function installKorean(): void {
  if (!isKorean) return;
  document.documentElement.lang = 'ko';
  const { alert, confirm, prompt } = window;
  window.alert = (message?: unknown) => alert.call(window, tr(String(message ?? '')));
  window.confirm = (message?: string) => confirm.call(window, tr(message ?? ''));
  window.prompt = (message?: string, value?: string) =>
    prompt.call(window, tr(message ?? ''), value);
}
