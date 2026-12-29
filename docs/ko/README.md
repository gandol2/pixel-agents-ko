# Pixel Agents 한국어판

[pixel-agents](https://github.com/pixel-agents-hq/pixel-agents) v1.7.0의 화면 문구를 한국어로 바꾼 포크입니다. 기능은 원본과 같습니다.

## 설치와 실행 (Windows, Node.js 20 이상, Git)

실행 중인 원래 `pixel-agents`를 먼저 끈 뒤 PowerShell에서 실행합니다.

```powershell
git clone https://github.com/gandol2/pixel-agents-ko
cd pixel-agents-ko
npm ci
npm run build
node dist/cli.js
```

다음부터는 이 폴더에서 `node dist/cli.js`만 실행하면 됩니다.

### 트레이 프로그램

`npm run tray`를 실행하면 이 폴더에 `PixelAgents.exe`가 생깁니다. 실행하면 창 없이 서버를 켜고 사무실을 엽니다. exe는 이 폴더의 파일을 쓰므로 옮기지 말고, 다른 곳에서 켜려면 바로가기를 만드세요.

| 메뉴                             | 하는 일                                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| 사무실 열기                      | 브라우저로 엽니다. 아이콘을 두 번 눌러도 됩니다                                                 |
| 접속 주소 복사                   | 주소에 PC를 조작할 수 있는 토큰이 있으니 공유하지 마세요                                        |
| 바로가기                         | 직접 추가하는 메뉴입니다. `바로가기 편집...`에서 `이름 = 주소, 폴더, 파일 또는 명령`을 적습니다 |
| 서버 다시 시작 / 중지, 로그 보기 | 다시 시작하거나 중지하면 사무실에서 실행한 에이전트도 종료됩니다                                |
| 시작 폴더 바꾸기                 | 사무실의 기본 폴더입니다. 처음에는 이 폴더입니다                                                |
| 별도 창으로 열기 (Edge)          | 주소창 없는 앱 창으로 엽니다                                                                    |
| Windows 시작 시 자동 실행        | 로그인할 때 트레이에만 켜집니다                                                                 |
| 비서 연결                        | 사무실 밖의 비서(`ai-biseo`)가 에이전트와 배치를 다루게 합니다. 다시 누르면 끊습니다            |
| 자동 업데이트                    | 새 커밋이 있으면 스스로 다시 빌드하고 켭니다. 누르면 끄거나 켭니다                              |
| 업데이트 확인                    | 새 버전이 있는지 바로 확인하고, 있으면 업데이트합니다                                           |

설정, 바로가기, 로그는 `%USERPROFILE%\.pixel-agents\tray`에 저장됩니다. 코드는 `tray/`에 있습니다.

- 영어로 보기: 주소 끝에 `lang=en`을 붙입니다(주소에 이미 `?`가 있으면 `&lang=en`). 한국어로 돌아올 때는 `lang=ko`입니다. 선택은 브라우저에 저장됩니다.
- 새 버전 받기: 트레이가 자동으로 합니다. 트레이를 쓰지 않으면 `git pull` 후 `npm ci`와 `npm run build`를 다시 실행합니다.

### 비서 연결

[ai-biseo](https://github.com/baruda-co-public/ai-biseo)의 비서가 사무실의 Pixel Office MCP를 쓰게 합니다. 트레이의 `비서 연결`이 `%USERPROFILE%\.pixel-agents\secretary.json`에 주소와 키를 만들고, 서버는 요청마다 이 파일을 확인합니다. 설정의 Pixel Office MCP도 켜져 있어야 합니다.

- 되는 것: 에이전트 목록, 화면 읽기, 실행, 지시, 종료, 배치 보기와 수정
- 안 되는 것: PC 셸, 폴더와 캐릭터 수정, 키 입력, 사용자 답을 기다리는 에이전트에게 글 보내기
- 코드: `server/src/mcp/secretary.ts`

### 밖에서 연 대화의 이름과 캐릭터 고정

Paseo나 터미널에서 연 대화(반투명 캐릭터)도 폴더별로 이름과 캐릭터를 고정할 수 있습니다. 사무실의 폴더 설정에 그 폴더를 등록하고 기본 캐릭터를 고르면, 사무실을 다시 켜거나 새 대화를 열어도 유지됩니다.

- 같은 폴더에서 두 대화를 동시에 열면 하나만 기본 캐릭터를 쓰고, 다른 하나는 다른 캐릭터를 씁니다. 둘 다 고정하려면 기본 캐릭터를 두 개 고릅니다.
- `rename_agent`로 바꾼 이름과 등록하지 않은 폴더의 캐릭터는 대화별로 기억합니다.
- 코드: `server/src/paletteAssigner.ts`의 `assignAdoptedLook`

### 버전과 자동 업데이트

버전은 `1.7.n`입니다. 앞의 `1.7`은 원본의 버전이라 바꾸지 않고, 커밋할 때 끝자리만 자동으로 올라갑니다(`scripts/ko/bump.mjs`, 문서만 고친 커밋은 제외). 화면 오른쪽 아래에 표시됩니다.

트레이는 2분마다 `main`의 새 커밋을 확인합니다. 이 PC에서 커밋한 것과 GitHub에 올라온 것 모두 해당합니다. 새 커밋이 있으면 서버를 끄고 다시 빌드해 켜고, 열린 화면도 새로고침합니다(`tray/update.mjs`).

- 사무실에서 실행 중인 에이전트나 셸이 있으면 끝날 때까지 기다립니다. 바로 하려면 `업데이트 확인`을 누릅니다.
- 커밋하지 않은 변경이 있으면 커밋할 때까지 기다립니다.
- 업데이트를 시작하면 알림이 뜨고, 1분쯤 뒤 사무실이 저절로 다시 켜집니다. 그 사이에 트레이를 껐다 켜도 빌드가 끝나기를 기다렸다가 새 버전으로 켭니다.
- 빌드에 실패하면 이전 빌드로 계속하고, 다음 커밋이 생기거나 `업데이트 확인`을 누르면 다시 시도합니다. 로그: `%USERPROFILE%\.pixel-agents\tray\update.log`

## 번역 방식

- 컴포넌트를 고치지 않고, 화면에 나오는 글자를 영어 원문을 키로 하는 사전에서 바꿉니다. 원본 업데이트를 병합할 때 충돌이 적습니다.
- 사전: `webview-ui/src/i18n-ko/messages/*.ts`, 원리: `webview-ui/src/i18n-ko/translate.ts`, 용어: [glossary.md](glossary.md)
- 사전에 없는 문구는 영어로 표시됩니다.
- 새 소식(변경 내역), 음악 제목, 터미널 안의 글, AI가 읽는 지침은 번역하지 않습니다.
- 사용자가 지은 이름이 화면 문구와 똑같으면(예: 폴더 이름이 `Settings`) 그 이름도 한국어로 보일 수 있습니다.

## 원본 새 버전 반영

```powershell
git remote add upstream https://github.com/pixel-agents-hq/pixel-agents   # 처음 한 번
git fetch upstream --tags
git merge v1.8.0                # 반영할 버전
npm ci                          # package.json의 버전 충돌은 원본의 새 버전(1.8.0)으로 정함
node scripts/ko/check.mjs       # 새로 생긴 영어 문구와 빠진 번역을 보여 줌 (Node.js 22.18 이상)
```

## 라이선스

Pixel Agents는 MIT, 한글 글꼴 [Galmuri](https://github.com/quiple/galmuri)는 SIL OFL 1.1(`webview-ui/public/fonts/Galmuri-LICENSE.txt`)입니다.
