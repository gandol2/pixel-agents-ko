// 사무실을 새 커밋으로 다시 빌드한다. 트레이가 서버를 끈 뒤에 부른다.
//   node tray/update.mjs          내려받기, 빌드, 실패하면 이전 빌드로 되돌리기
//   node tray/update.mjs --check  할 일이 있는지만 본다. 종료 코드: 0 없음, 10 새 버전 있음, 11 커밋하지 않은 변경이 있어 미룸,
//                                12 새 커밋이 없지만 GitHub에 연결하지 못함. --retry를 붙이면 실패했던 커밋도 다시 본다
import { execFileSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { homedir } from 'node:os';
import * as path from 'node:path';

const READY = 10;
const DIRTY = 11;
const OFFLINE = 12;
const BRANCH = 'main';
const FETCH_TIMEOUT_MS = 20_000;

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const dataDir = path.join(homedir(), '.pixel-agents', 'tray');
const backup = path.join(dataDir, 'dist-backup');
// 빌드하는 동안만 있다. 그사이에 켜진 트레이는 이 프로세스가 끝나기를 기다린다.
const runningFile = path.join(dataDir, 'update-running.txt');
const failedFile = path.join(dataDir, 'update-failed.txt');
// 빌드 결과와 함께 두어, dist나 node_modules를 지우면 기록도 사라지게 한다.
const builtFile = path.join(dist, 'built-commit');
const depsFile = path.join(root, 'node_modules', '.installed-lock');

const git = (...args) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: FETCH_TIMEOUT_MS,
    windowsHide: true,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  }).trim();
const succeeds = (run) => {
  try {
    run();
    return true;
  } catch {
    return false;
  }
};
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : '');

/** 빌드할 커밋. GitHub이 앞서 있을 때만 그쪽을 쓰고, 이 PC에만 있는 커밋은 그대로 빌드한다. */
function findTarget() {
  const online = succeeds(() => git('fetch', '--quiet', 'origin', BRANCH)); // 인터넷이 없어도 이 PC의 커밋은 반영한다.
  const head = git('rev-parse', 'HEAD');
  const behind =
    succeeds(() => git('merge-base', '--is-ancestor', 'HEAD', `origin/${BRANCH}`)) &&
    git('rev-parse', `origin/${BRANCH}`) !== head;
  return { online, behind, commit: behind ? git('rev-parse', `origin/${BRANCH}`) : head };
}

function onlyDocsChanged(from, to) {
  try {
    const files = git('diff', '--name-only', from, to).split('\n').filter(Boolean);
    return files.every((file) => file.endsWith('.md'));
  } catch {
    return false;
  }
}

function check() {
  if (git('branch', '--show-current') !== BRANCH) return 0;
  const { online, commit } = findTarget();
  const nothing = online ? 0 : OFFLINE;
  const built = read(builtFile);
  if (commit === built) return nothing;
  if (commit === read(failedFile) && !process.argv.includes('--retry')) return nothing;
  if (built && onlyDocsChanged(built, commit)) return nothing;
  return git('status', '--porcelain', '--untracked-files=no') ? DIRTY : READY;
}

/** 버전만 바뀐 package-lock.json은 같은 것으로 본다. */
function lockHash() {
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  delete lock.version;
  delete lock.packages[''].version;
  return createHash('sha256').update(JSON.stringify(lock)).digest('hex');
}

function update() {
  const { behind, commit } = findTarget();
  const run = (command) => {
    console.log(`\n> ${command}`);
    execSync(command, { cwd: root, stdio: 'inherit', windowsHide: true });
  };
  fs.mkdirSync(dataDir, { recursive: true });
  fs.rmSync(backup, { recursive: true, force: true });
  if (fs.existsSync(dist)) fs.cpSync(dist, backup, { recursive: true });
  try {
    if (behind) run(`git merge --ff-only origin/${BRANCH}`);
    if (read(depsFile) !== lockHash()) {
      run('npm ci');
      fs.writeFileSync(depsFile, lockHash());
    }
    run('npm run build');
    run('npm run tray');
  } catch (error) {
    console.error(`\n업데이트하지 못했습니다. 이전 빌드로 되돌립니다.\n${error.message}`);
    if (fs.existsSync(backup)) {
      fs.rmSync(dist, { recursive: true, force: true });
      fs.cpSync(backup, dist, { recursive: true });
    }
    fs.writeFileSync(failedFile, commit); // 같은 커밋으로 계속 다시 시도하지 않는다.
    return 1;
  }
  fs.writeFileSync(builtFile, git('rev-parse', 'HEAD'));
  fs.rmSync(failedFile, { force: true });
  fs.rmSync(backup, { recursive: true, force: true });
  return 0;
}

if (process.argv.includes('--check')) {
  process.exitCode = check();
} else {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(runningFile, String(process.pid));
  try {
    process.exitCode = update();
  } finally {
    fs.rmSync(runningFile, { force: true });
  }
}
