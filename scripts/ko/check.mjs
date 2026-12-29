// 번역 점검: node scripts/ko/check.mjs [묶음] [--list]   (--list: 문구 전체를 위치와 함께 출력)
import * as fs from 'node:fs';
import * as path from 'node:path';

import { extract, root, sourceFiles } from './extract.mjs';

const args = process.argv.slice(2);
const list = args.includes('--list');
const only = args.find((a) => !a.startsWith('--'));
const DIR = 'webview-ui/src/i18n-ko/messages';

/** 파일 경로 → 묶음. 위에서부터 먼저 맞는 것. */
const GROUPS = [
  [
    'characters',
    /^(webview-ui\/src\/characters\/|core\/src\/(characters|defaultCharacterProfiles|characterProfiles))/,
  ],
  [
    'settings',
    /^webview-ui\/src\/(settings|usage)\/|components\/(VersionIndicator|ChangelogModal|DebugView|ui\/)/,
  ],
  ['intro', /components\/(Intro|intro|LoadingScene|loading|MigrationNotice)|\/tutorial\//],
  [
    'office',
    /^core\/|^webview-ui\/src\/(office|officeMcp|hooks|music)\/|^webview-ui\/src\/[^/]+$|components\/(EditActionBar|AgentEditUndoBar|ZoomControls)/,
  ],
  ['panels', /^webview-ui\//],
];
const groupOf = (file) => GROUPS.find(([, match]) => match.test(file))[0];
const NAMES = [...GROUPS.map(([name]) => name), 'server'];

const messages = {};
const ignored = {};
for (const name of NAMES) {
  messages[name] = (await import(path.join(root, DIR, `${name}.ts`)))[name];
  ignored[name] = JSON.parse(
    fs.readFileSync(path.join(root, `scripts/ko/ignore/${name}.json`), 'utf8'),
  );
}
const all = Object.assign({}, ...Object.values(messages));
const skip = new Set(Object.values(ignored).flat());

let problems = 0;
const report = (text) => {
  problems += 1;
  console.log(text);
};

const entries = extract([...sourceFiles('webview-ui/src'), ...sourceFiles('core/src')]);
for (const { key, kind, at } of entries) {
  const groups = [...new Set(at.map((a) => groupOf(a.split(':')[0])))];
  if (only && !groups.includes(only)) continue;
  const done = key in all || skip.has(key);
  if (list)
    console.log(
      `${done ? '완료' : '남음'} [${kind}] ${JSON.stringify(key)}  ${at.slice(0, 3).join(' ')}`,
    );
  else if (!done) report(`번역 없음 [${kind}] ${JSON.stringify(key)}  ${at[0]}`);
}

const TOKEN = /\{\d+\}|<\d+\/>/g;
const seen = new Map();
for (const name of NAMES) {
  for (const [english, korean] of Object.entries(messages[name])) {
    const say = (what) => {
      if (!only || only === name)
        report(`${what} (${name}) ${JSON.stringify(english)} → ${JSON.stringify(korean)}`);
    };
    const before = seen.get(english);
    if (before && before.korean !== korean) say(`다른 파일(${before.name})과 번역이 다름`);
    seen.set(english, { korean, name });
    const has = new Set(english.match(TOKEN) ?? []);
    const used = new Set((korean.match(/\{\d+!?\}|<\d+\/>/g) ?? []).map((t) => t.replace('!', '')));
    for (const t of used) if (!has.has(t)) say(`원문에 없는 자리표시자 ${t}`);
    for (const t of has) {
      if (used.has(t)) continue;
      // 복수형 s처럼 앞 글자에 붙은 값은 한국어에 없어도 된다.
      if (t.startsWith('{') && new RegExp(`[A-Za-z]\\${t.replace('}', '\\}')}`).test(english))
        continue;
      say(`빠진 자리표시자 ${t}`);
    }
    if (english !== english.trim()) say('원문 앞뒤에 공백이 있음');
    if (korean === '') say('빈 번역');
  }
}
if (!list)
  console.log(
    problems
      ? `\n문제 ${problems}건`
      : `문제 없음 (번역 ${Object.keys(all).length}개, 제외 ${skip.size}개)`,
  );
process.exitCode = problems ? 1 : 0;
