// PixelAgents.exe를 만든다: npm run tray
// Windows에 들어 있는 C# 컴파일러를 쓰므로 따로 설치할 것이 없다.
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const exe = path.join(root, 'PixelAgents.exe');
const old = path.join(root, 'PixelAgents.old.exe');

const csc = ['Framework64', 'Framework']
  .map((dir) =>
    path.join(process.env.WINDIR ?? 'C:\\Windows', 'Microsoft.NET', dir, 'v4.0.30319', 'csc.exe'),
  )
  .find((file) => fs.existsSync(file));
if (process.platform !== 'win32' || !csc) {
  console.error('PixelAgents.exe는 .NET Framework 4가 있는 Windows에서만 만들 수 있습니다.');
  process.exit(1);
}

// 실행 중인 exe는 덮어쓸 수 없지만 이름은 바꿀 수 있다.
fs.rmSync(old, { force: true });
if (fs.existsSync(exe)) fs.renameSync(exe, old);
try {
  execFileSync(
    csc,
    [
      '/nologo',
      '/target:winexe',
      '/optimize+',
      '/codepage:65001',
      '/utf8output',
      `/out:${exe}`,
      `/win32icon:${path.join(root, 'webview-ui', 'public', 'favicon.ico')}`,
      `/win32manifest:${path.join(root, 'tray', 'app.manifest')}`,
      '/r:System.dll',
      '/r:System.Drawing.dll',
      '/r:System.Management.dll',
      '/r:System.Windows.Forms.dll',
      path.join(root, 'tray', 'PixelAgentsTray.cs'),
    ],
    { stdio: 'inherit' },
  );
} catch {
  if (fs.existsSync(old)) fs.renameSync(old, exe);
  console.error('PixelAgents.exe를 만들지 못했습니다.');
  process.exit(1);
}
console.log(`만들었습니다: ${exe}`);
