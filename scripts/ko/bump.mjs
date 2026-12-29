// 커밋할 때 끝자리 버전을 올린다(.husky/pre-commit). 앞의 두 자리(1.7)는 원본의 버전이라 바꾸지 못하게 막는다.
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const FILES = ['package.json', 'package-lock.json'];
const git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
const versionIn = (ref) => JSON.parse(git('show', `${ref}:package.json`)).version;
const upstream = (version) => version.split('.').slice(0, 2).join('.');

function bump() {
  // 원본의 새 버전을 병합할 때만 앞자리가 바뀐다.
  if (fs.existsSync(path.resolve(root, git('rev-parse', '--git-path', 'MERGE_HEAD')))) return;
  const staged = git('diff', '--cached', '--name-only').split('\n').filter(Boolean);
  if (staged.every((file) => file.endsWith('.md'))) return;

  const before = versionIn('HEAD');
  const now = versionIn('');
  if (upstream(now) !== upstream(before)) {
    throw new Error(
      `버전 앞자리는 원본의 것이라 바꿀 수 없습니다: ${before} → ${now}. 끝자리만 올리세요.`,
    );
  }
  if (now !== before) return; // 직접 올렸다.
  if (git('diff', '--name-only', '--', ...FILES)) {
    throw new Error(
      `${FILES.join(', ')}에 스테이징하지 않은 변경이 있습니다. 먼저 git add 하세요.`,
    );
  }

  const next = `${upstream(before)}.${Number(before.split('.')[2]) + 1}`;
  for (const [name, count] of [
    ['package.json', 1],
    ['package-lock.json', 2],
  ]) {
    const file = path.join(root, name);
    let left = count;
    const text = fs
      .readFileSync(file, 'utf8')
      .replace(/"version": "([^"]+)"/g, (found, version) =>
        left > 0 && version === before && left-- ? `"version": "${next}"` : found,
      );
    const json = JSON.parse(text);
    if (json.version !== next || (json.packages && json.packages[''].version !== next)) {
      throw new Error(`${name}의 버전을 올리지 못했습니다.`);
    }
    fs.writeFileSync(file, text);
  }
  git('add', '--', ...FILES);
  console.log(`버전: ${before} → ${next}`);
}

try {
  bump();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
