/** 영어 원문 → 한국어. 형식은 ../translate.ts, 용어는 docs/ko/glossary.md 참고. */
export const server: Readonly<Record<string, string>> = {
  // ── 작업 상태 (providers/hook/claude/claude.ts formatToolStatus) ──
  'Reading {0}': '{0} 읽는 중',
  'Editing {0}': '{0} 수정 중',
  'Writing {0}': '{0} 작성 중',
  'Running: {0}': '실행 중: {0}',
  'Searching files': '파일 검색 중',
  'Searching code': '코드 검색 중',
  'Fetching web content': '웹 페이지 가져오는 중',
  'Searching the web': '웹 검색 중',
  'Subtask: {0}': '하위 작업: {0}',
  'Running subtask': '하위 작업 실행 중',
  'Waiting for your answer': '답변을 기다리는 중',
  Planning: '계획 세우는 중',
  'Editing notebook': '노트북 수정 중',
  'Creating team: {0}': '팀 만드는 중: {0}',
  'Creating team': '팀 만드는 중',
  'Sending message': '메시지 보내는 중',
  'Using {0}': '{0} 사용 중',

  // ── 훅 동의 (providers/hook/claude/consentCopy.ts) ──
  'Your agents react the instant they work, through Claude Code hooks.':
    'Claude Code 훅으로 에이전트의 작업이 곧바로 사무실에 나타납니다.',
  'So your agents move in real time, Pixel Agents adds hooks for {0} Claude Code events to ~/.claude/settings.json (your existing settings are kept, with a one-time backup in settings.json.pixel-agents.backup). The events, tool names and tool inputs included, go only to the Pixel Agents server on this machine (127.0.0.1), unless you start it with --host. Remove them any time in Settings → Instant Detection (Hooks).':
    '에이전트가 실시간으로 움직이도록 Pixel Agents가 Claude Code 이벤트 {0}개에 대한 훅을 ~/.claude/settings.json에 추가합니다(기존 설정은 그대로 두며, settings.json.pixel-agents.backup에 한 번 백업합니다). 도구 이름과 도구 입력 내용을 포함한 이벤트는 이 컴퓨터의 Pixel Agents 서버(127.0.0.1)로만 전송됩니다. 단, 서버를 --host로 시작한 경우는 예외입니다. 설정 → 즉시 감지(훅)에서 언제든지 제거할 수 있습니다.',

  // ── Pixel Office MCP (mcp/consentCopy.ts, toolGroups.ts, tools/*.ts) ──
  'Agents that use the office': '사무실을 사용하는 에이전트',
  'Agents you launch here can see and change the office, and work with each other.':
    '여기서 실행한 에이전트가 사무실을 보고 바꾸며 서로 협력할 수 있습니다.',
  'Agents you launch here get the Pixel Agents Office MCP, with a key of their own that ends with them: they can see the office and its agents, edit the layout and the characters, launch and close agents, read other agents’ terminals and send them messages. Directories, PC shells and answering an agent’s prompts are left to you and your connected assistant. Nothing is written to ~/.claude, and Claude Code’s permission prompts still apply. In Settings, turn it off or limit agents per tool group (layout, characters, agents, Directories, PC shells, help) to read-only or none.':
    '여기서 실행한 에이전트는 Pixel Agents Office MCP와, 에이전트가 종료되면 함께 사라지는 전용 키를 받습니다. 에이전트는 사무실과 다른 에이전트를 보고, 사무실 배치와 캐릭터를 수정하고, 에이전트를 실행하거나 닫고, 다른 에이전트의 터미널을 읽고 메시지를 보낼 수 있습니다. 폴더를 등록하거나 바꾸고, PC 셸을 쓰고, 에이전트의 승인 요청에 답하는 일은 사용자와 연결된 비서만 할 수 있습니다. ~/.claude에는 아무것도 쓰지 않으며, Claude Code의 승인 요청은 그대로 적용됩니다. 설정에서 이 기능을 끄거나 도구 그룹(사무실 배치, 캐릭터, 에이전트, 폴더, PC 셸, 도움말)별로 읽기 전용 또는 사용 안 함으로 제한할 수 있습니다.',
  'See the floor plan, the furniture catalogue and a picture of the office; edit the layout and undo that edit; link and unlink folders of external assets.':
    '평면도, 가구 목록, 사무실 그림을 보고, 사무실 배치를 수정하거나 그 수정을 실행 취소하고, 외부 에셋 폴더를 연결하거나 해제합니다.',
  'See the wardrobe and the cast; make or restyle characters and undo that edit.':
    '옷장과 캐릭터 목록을 보고, 캐릭터를 만들거나 꾸미고 그 수정을 실행 취소합니다.',
  'List the agents and read their terminals; message them, walk over to things, launch and close agents.':
    '에이전트 목록과 터미널을 보고, 메시지를 보내고, 사무실 안을 걸어 다니고, 에이전트를 실행하거나 닫습니다.',
  Directories: '폴더',
  'See the Directories agents launch into; add, change or remove them.':
    '에이전트가 실행되는 폴더를 보고, 추가, 변경, 제거합니다.',
  'PC shells': 'PC 셸',
  'List and read PC shells (plain terminals on this machine); open, type into and close them.':
    'PC 셸(이 컴퓨터의 일반 터미널)의 목록과 내용을 보고, 열고, 입력하고, 닫습니다.',
  "Read Pixel Agents' feature guide.": 'Pixel Agents의 기능 안내를 읽습니다.',
  'Get the office layout': '사무실 배치 보기',
  'Send message': '메시지 보내기',
  'Edit the Directories': '폴더 수정',
  'Undo the last layout edit': '마지막 사무실 배치 수정 실행 취소',
  'Read PC shell': 'PC 셸 읽기',
  'Pixel Agents feature guide': 'Pixel Agents 기능 안내',
  'Undo the last Character edit': '마지막 캐릭터 수정 실행 취소',
  'List characters': '캐릭터 목록 보기',
  'Type in PC shell': 'PC 셸에 입력',
  'List the furniture catalogue': '가구 목록 보기',
  'Visit a spot': '특정 위치로 걸어가기',
  'Close PC shell': 'PC 셸 닫기',
  'List the character wardrobe': '캐릭터 옷장 보기',
  'List Directories': '폴더 목록 보기',
  'Read agent terminal': '에이전트 터미널 읽기',
  'Edit the characters': '캐릭터 수정',
  'List PC shells': 'PC 셸 목록 보기',
  'List agents': '에이전트 목록 보기',
  'Picture the office layout': '사무실 배치 그림 보기',
  'Open PC shell': 'PC 셸 열기',
  'Edit the office layout': '사무실 배치 수정',
  'List external assets': '외부 에셋 목록 보기',
  'Edit the external assets': '외부 에셋 연결과 해제',

  // ── 에이전트의 수정을 실행 취소하지 못한 이유 (mcp/layoutEdits.ts, characterEdits.ts) ──
  'Someone has unsaved changes in the office layout editor, so the layout is locked. Try again once they save, reset or close the editor (or ask the user to).':
    '사무실 배치 편집기에 저장하지 않은 변경 사항이 있어 배치가 잠겨 있습니다. 편집기에서 저장하거나 초기화하거나 편집기를 닫은 뒤 다시 시도하세요.',
  'There is no agent layout edit to undo.': '실행 취소할 에이전트의 사무실 배치 수정이 없습니다.',
  'The layout changed since the last agent edit (someone saved over it), so undo would discard newer work; nothing was undone.':
    '에이전트가 마지막으로 수정한 뒤 누군가 사무실 배치를 다시 저장했습니다. 실행 취소하면 이후 작업이 사라지므로 아무것도 되돌리지 않았습니다.',
  'The layout could not be saved; nothing was undone. Try again.':
    '사무실 배치를 저장하지 못해 아무것도 되돌리지 않았습니다. 다시 시도하세요.',
  'Someone has unsaved changes in the Characters view, so the roster is locked. Try again once they save or discard them (or ask the user to).':
    '캐릭터 화면에 저장하지 않은 변경 사항이 있어 캐릭터 목록이 잠겨 있습니다. 변경 사항을 저장하거나 버린 뒤 다시 시도하세요.',
  'There is no agent Character edit to undo.': '실행 취소할 에이전트의 캐릭터 수정이 없습니다.',
  'The characters or the Directories it touched changed since the last agent Character edit (someone saved over it), so undo would discard newer work; nothing was undone.':
    '에이전트가 마지막으로 캐릭터를 수정한 뒤 누군가 캐릭터나 관련 폴더를 다시 저장했습니다. 실행 취소하면 이후 작업이 사라지므로 아무것도 되돌리지 않았습니다.',
  'The characters could not be saved; nothing was undone. Try again.':
    '캐릭터를 저장하지 못해 아무것도 되돌리지 않았습니다. 다시 시도하세요.',
  "The characters were put back but the Directories' default characters could not be, and the edit could not be restored either. Check list_characters.":
    '캐릭터는 되돌렸지만 폴더의 기본 캐릭터는 되돌리지 못했고, 수정한 상태로 복구하지도 못했습니다. 캐릭터 목록을 확인하세요.',

  // ── 튜토리얼 (tutorial/tutorialCopy.ts, tutorial.ts, mcp/composeOfficeMcp.ts) ──
  'Want me to show you around?': '제가 사무실을 안내해 드릴까요?',
  'The tutorial is already running (agent {0}).': '튜토리얼이 이미 진행 중입니다(에이전트 {0}).',
  'The tutorial is already starting.': '튜토리얼을 이미 시작하는 중입니다.',
  "{0} couldn't start: {1}": '{0}: 시작하지 못했습니다. {1!}',
  "{0}'s session ended as it started.": '{0}: 세션이 시작되자마자 종료되었습니다.',
  "This office can't launch the tutorial's Guide.":
    '이 사무실에서는 튜토리얼 가이드를 실행할 수 없습니다.',
  'The tutorial runs on the Pixel Agents Office MCP: turn it on in Settings first.':
    '튜토리얼에는 Pixel Agents Office MCP가 필요합니다. 먼저 설정에서 켜세요.',
  "The tutorial runs on the Pixel Agents Office MCP, which {0} can't be given.":
    '튜토리얼에는 Pixel Agents Office MCP가 필요하지만 {0}에는 제공할 수 없습니다.',
  "This window shares another window's office: start the tutorial from that one.":
    '이 창은 다른 창의 사무실을 함께 쓰고 있습니다. 그 창에서 튜토리얼을 시작하세요.',
  'The office is still starting.': '사무실을 아직 시작하는 중입니다.',

  // ── 로그인 (cliSignIn.ts, claudeSignIn.ts) ──
  'The sign-in took too long and was ended. Start it again.':
    '로그인 시간이 초과되어 종료되었습니다. 다시 시작하세요.',
  'The sign-in ended before it finished.': '로그인이 완료되기 전에 종료되었습니다.',
  "Claude Code couldn't be started. Is it installed?":
    'Claude Code를 시작하지 못했습니다. 설치되어 있는지 확인하세요.',
  '{0} still reports no login. Try again.':
    '{0}에서 아직 로그인이 확인되지 않습니다. 다시 시도하세요.',

  // ── 사용량 막대 (claudeUsageBridge.ts, usageLimits.ts, statusLineInstaller.ts) ──
  "See how much of your Claude plan's limits is left.":
    'Claude 요금제의 남은 사용 한도를 볼 수 있습니다.',
  "See how much of your {0} plan's limits is left.":
    '{0} 요금제의 남은 사용 한도를 볼 수 있습니다.',
  "To show how much of your plan's limits is left in the top-left corner, Pixel Agents wraps your status line in ~/.claude/settings.json. It keeps working and looks the same (with no status line, Claude Code hides some footer hints). A one-time backup is saved as settings.json.pixel-agents.backup.":
    '요금제의 남은 한도를 왼쪽 위에 표시하기 위해 Pixel Agents가 ~/.claude/settings.json의 상태 표시줄 명령을 감싸서 실행합니다. 상태 표시줄은 전과 똑같이 작동하고 똑같이 보입니다(상태 표시줄을 쓰지 않았다면 Claude Code가 하단 도움말 일부를 숨깁니다). 기존 설정은 settings.json.pixel-agents.backup으로 한 번 백업합니다.',
  "Only your usage percentages and reset times, and each session's context percentage, are sent, to the Pixel Agents server on this machine.":
    '사용량 비율과 초기화 시각, 세션별 컨텍스트 비율만 이 컴퓨터의 Pixel Agents 서버로 전송됩니다.',
  'You can turn this off at any time from Settings → Usage Bars.':
    '설정 → 사용량 막대에서 언제든지 끌 수 있습니다.',
  'This server cannot install the usage bridge.': '이 서버에서는 사용량 연결을 설치할 수 없습니다.',
  '{0} — usage bars not connected.': '사용량 막대를 연결하지 못했습니다. {0!}',
  '{0} — status line left in place.': '상태 표시줄을 되돌리지 못해 그대로 두었습니다. {0!}',
  'Could not install the status line script — status line left unchanged.':
    '상태 표시줄 스크립트를 설치하지 못해 상태 표시줄을 바꾸지 않았습니다.',
  "Couldn't parse ~/.claude/settings.json":
    '~/.claude/settings.json 파일의 형식을 해석할 수 없습니다.',
  '~/.claude/settings.json is being modified by another process':
    '다른 프로세스가 ~/.claude/settings.json 파일을 수정하고 있습니다.',
  '{0} exists but is not a regular file, so no backup of settings.json could be made — move or remove it':
    '{0} 경로에 일반 파일이 아닌 항목이 있어 settings.json을 백업하지 못했습니다. 그 항목을 옮기거나 제거하세요.',
  'statusLine in ~/.claude/settings.json is not a command status line — fix or remove it':
    '~/.claude/settings.json의 statusLine이 명령형 상태 표시줄이 아닙니다. 고치거나 제거하세요.',
  "Usage Bars can't wrap your own status line on Windows yet — remove it from ~/.claude/settings.json to connect them":
    'Windows에서는 아직 직접 설정한 상태 표시줄에 사용량 막대를 연결할 수 없습니다. 연결하려면 ~/.claude/settings.json에서 상태 표시줄을 제거하세요.',
  "The Pixel Agents status line in ~/.claude/settings.json was edited by hand, so the original can't be restored — fix or remove it":
    '~/.claude/settings.json의 Pixel Agents 상태 표시줄이 직접 수정되어 원래 설정을 복원할 수 없습니다. 고치거나 제거하세요.',

  // ── 터미널과 PC 셸 (constants.ts, terminal/, pcShells.ts, pcShellPlace.ts) ──
  'Terminal disabled with --no-terminal.': '--no-terminal 옵션으로 터미널을 사용하지 않습니다.',
  'Open the URL the CLI printed (with its ?token=), at localhost or a name passed with --allowed-host, to launch agents from this browser.':
    '이 브라우저에서 에이전트를 실행하려면 CLI가 출력한 URL(?token= 포함)을 localhost 또는 --allowed-host로 지정한 이름으로 여세요.',
  'This office runs no terminals, so a PC opens no shell.':
    '이 사무실에서는 터미널을 실행하지 않으므로 PC에서 셸을 열 수 없습니다.',
  'The terminal is unavailable.': '터미널을 사용할 수 없습니다.',
  "The agent's terminal could not start.": '에이전트의 터미널을 시작하지 못했습니다.',
  'The PTY host stopped. Restart the server to start a new one.':
    'PTY 호스트가 중지되었습니다. 새로 시작하려면 서버를 다시 시작하세요.',
  'No working PTY module. Tried -- {0}': '작동하는 PTY 모듈이 없습니다. 시도한 모듈: {0}',
  'No PTY module candidates configured.': '사용할 PTY 모듈이 설정되어 있지 않습니다.',
  'No piece {0} in the layout.': '사무실 배치에 {0} 가구가 없습니다.',
  'Piece {0} opens no terminal.': '{0} 가구에서는 터미널을 열 수 없습니다.',
  '"{0}" is not a Directory of this PC\'s Area.':
    '"{0}" 폴더는 이 PC가 있는 구역에 연결되어 있지 않습니다.',
  'The shell could not start: {0}': '셸을 시작하지 못했습니다: {0}',

  // ── 폴더 (directories.ts, worktreeGit.ts) ──
  'Enter a directory path.': '폴더 경로를 입력하세요.',
  'No such directory: {0}': '폴더를 찾을 수 없습니다: {0}',
  'Not a directory: {0}': '폴더가 아닙니다: {0}',
  '"{0}" can\'t start a git branch name.': 'Git 브랜치 이름은 "{0}"(으)로 시작할 수 없습니다.',
  "Couldn't save the change: writing ~/.pixel-agents/config.json failed (see the host's log).":
    '변경 사항을 저장하지 못했습니다. ~/.pixel-agents/config.json 파일에 쓸 수 없습니다(호스트의 로그를 확인하세요).',

  // ── Worktree 만들기, 이어 하기 (worktreeNames/Create/Launch/Options/Resume/Restore.ts, conversations.ts) ──
  'Give the worktree a name.': 'Worktree 이름을 입력하세요.',
  'A worktree name can be at most {0} characters.':
    'Worktree 이름은 최대 {0}자까지 쓸 수 있습니다.',
  'A worktree name can only use letters, digits, ".", "_" and "-", starting with a letter or digit.':
    'Worktree 이름에는 영문자, 숫자, ".", "_", "-"만 쓸 수 있으며 영문자나 숫자로 시작해야 합니다.',
  '"{0}" can\'t be a branch name.': '"{0}"은(는) 브랜치 이름으로 쓸 수 없습니다.',
  '{0} is not a git repository.': 'Git 저장소가 아닙니다: {0}',
  '{0} is inside a git repository, not its root.':
    'Git 저장소의 최상위 폴더가 아니라 그 안에 있는 폴더입니다: {0}',
  '{0} has no commits yet.': '아직 커밋이 없는 저장소입니다: {0}',
  '{0} is not a Directory.': '사무실에 등록된 폴더가 아닙니다: {0}',
  'No free worktree name after {0} tries: every one was taken by a folder or a branch.':
    '{0}번 시도했지만 쓸 수 있는 Worktree 이름을 찾지 못했습니다. 모두 이미 있는 폴더나 브랜치 이름입니다.',
  "Couldn't read {0}'s current commit.": '현재 커밋을 읽지 못했습니다: {0}',
  'A worktree folder named "{0}" already exists.': '"{0}" Worktree 폴더가 이미 있습니다.',
  'A branch named "{0}" already exists.': '"{0}" 브랜치가 이미 있습니다.',
  'No branch to start from.': '시작할 브랜치가 없습니다.',
  "The branch {0} doesn't exist.": '{0} 브랜치가 없습니다.',
  "Couldn't write {0}: {1}": '{0} 파일에 쓰지 못했습니다: {1}',
  'git failed': 'Git 명령이 실패했습니다.',
  "The Worktree {0} was made, but its agent's terminal could not start.":
    '{0} Worktree는 만들었지만 에이전트의 터미널을 시작하지 못했습니다.',
  "The Worktree {0} is back, but its agent's terminal could not start.":
    '{0} Worktree는 복원했지만 에이전트의 터미널을 시작하지 못했습니다.',
  "{0}'s worktree {1} is gone.": '{0}의 {1} Worktree가 더 이상 없습니다.',
  'This coding agent files no sessions by folder.':
    '이 코딩 에이전트는 세션을 폴더별로 보관하지 않습니다.',
  '{0} already exists.': '이미 있습니다: {0}',
  "Couldn't move the conversation: {0}": '대화를 옮기지 못했습니다: {0}',
  "The branch {0} was deleted, so its Worktree can't be rebuilt.":
    '{0} 브랜치가 삭제되어 Worktree를 다시 만들 수 없습니다.',
  'something that is not this Worktree sits at {0}.':
    '이 Worktree가 있어야 할 자리에 다른 항목이 있습니다: {0}',

  // ── Worktree 정리 (worktreeLeave/Retire/Registry.ts, cliWorktrees.ts) ──
  'An agent is still running in {0}.': '{0}에서 아직 에이전트가 실행 중입니다.',
  'A {0} session (pid {1}) is still running in {2}.':
    '{2}에서 아직 {0} 세션(pid {1})이 실행 중입니다.',
  'an agent on {0} holds {1}.': '{0}의 에이전트가 {1}을(를) 사용 중입니다.',
  'an agent in another Pixel Agents process (pid {0}) is running in {1}.':
    '{1}에서 다른 Pixel Agents 프로세스(pid {0})의 에이전트가 실행 중입니다.',
  'There is no {0} worktree {1} here.': '여기에는 {0}의 {1} Worktree가 없습니다.',
  'There is no Worktree {0} in {1}.': '{1} 폴더에 {0} Worktree가 없습니다.',
  "{0} is {1}'s worktree: Pixel Agents can only remove it.":
    '{0}은(는) {1}에서 만든 Worktree이므로 Pixel Agents에서는 제거만 할 수 있습니다.',
  'Unknown choice: {0}': '알 수 없는 선택입니다: {0}',
  'unknown choice.': '알 수 없는 선택입니다.',
  'Discarding needs the number of files you confirmed losing.':
    '버리려면 사라져도 된다고 확인한 파일 수가 필요합니다.',
  'discarding needs the number of files you confirmed losing.':
    '버리려면 사라져도 된다고 확인한 파일 수가 필요합니다.',
  '{0} now has {1} uncommitted files, more than the {2} you agreed to discard.':
    '{0}의 커밋하지 않은 파일이 {1}개로 늘어, 버리기로 확인한 {2}개보다 많습니다.',
  '{0} holds 1 uncommitted file; confirm losing it first.':
    '{0}에 커밋하지 않은 파일이 1개 있습니다. 이 파일이 사라져도 되는지 먼저 확인하세요.',
  '{0} holds {1} uncommitted files; confirm losing them first.':
    '{0}에 커밋하지 않은 파일이 {1}개 있습니다. 이 파일들이 사라져도 되는지 먼저 확인하세요.',
  '{0} has 1 commit merged nowhere else; confirm losing it first.':
    '{0}에 다른 곳에 병합되지 않은 커밋이 1개 있습니다. 이 커밋이 사라져도 되는지 먼저 확인하세요.',
  '{0} has {1} commits merged nowhere else; confirm losing them first.':
    '{0}에 다른 곳에 병합되지 않은 커밋이 {1}개 있습니다. 이 커밋들이 사라져도 되는지 먼저 확인하세요.',
  '{0} is not parked: its folder is still there.':
    '{0}은(는) 아직 폴더가 남아 있어 브랜치를 삭제할 수 없습니다.',
  'its .git file is missing, so git cannot tell what it holds.':
    '.git 파일이 없어 Git에서 폴더 내용을 확인할 수 없습니다.',
  'git does not list it as a linked worktree of {0}.':
    'Git의 Worktree 목록에 이 폴더가 없습니다. 저장소: {0}',
  "couldn't move what's left of it aside: {0}": '남은 파일을 다른 곳으로 옮기지 못했습니다: {0}',
  'git does not read it as its own checkout, so nothing is saved.':
    'Git에서 이 폴더를 독립된 체크아웃으로 인식하지 않아 아무것도 저장하지 않았습니다.',
  'it is not a Worktree Pixel Agents made.': 'Pixel Agents가 만든 Worktree가 아닙니다.',
  'it is not under {0}.': '정해진 Worktree 폴더 안에 있지 않습니다: {0}',
  'its folder resolves outside {0}.': '폴더의 실제 위치가 정해진 Worktree 폴더 밖에 있습니다: {0}',

  // ── 외부 에셋 (externalAssetShape.ts, externalAssetImport.ts, externalAssetRoutes.ts, wsAuth.ts) ──
  'Nothing recognised: link a pack (a folder holding assets/furniture, assets/characters or assets/pets), one furniture (a folder holding its manifest.json) or one image (a character sheet char_N.png, a pet sheet pet.png)':
    '인식할 수 있는 에셋이 없습니다. 팩(assets/furniture, assets/characters, assets/pets 중 하나가 있는 폴더), 가구 하나(manifest.json이 있는 폴더), 이미지 하나(캐릭터 시트 char_N.png 또는 반려동물 시트 pet.png) 중에서 연결하세요.',
  'Nothing recognised: import a pack (a folder holding assets/furniture, assets/characters or assets/pets), one furniture (a folder holding its manifest.json) or one image (a character sheet char_N.png, a pet sheet pet.png)':
    '인식할 수 있는 에셋이 없습니다. 팩(assets/furniture, assets/characters, assets/pets 중 하나가 있는 폴더), 가구 하나(manifest.json이 있는 폴더), 이미지 하나(캐릭터 시트 char_N.png 또는 반려동물 시트 pet.png) 중에서 가져오세요.',
  'Nothing recognised: a pack keeps its art in assets/furniture, assets/characters or assets/pets':
    '인식할 수 있는 에셋이 없습니다. 팩의 이미지는 assets/furniture, assets/characters, assets/pets 중 한 곳에 있어야 합니다.',
  'Nothing recognised: one furniture is a folder holding its manifest.json and images':
    '인식할 수 있는 에셋이 없습니다. 가구는 manifest.json과 이미지가 들어 있는 폴더여야 합니다.',
  'Nothing recognised: an image is a character sheet (char_N.png) or a pet sheet (pet.png)':
    '인식할 수 있는 에셋이 없습니다. 이미지는 캐릭터 시트(char_N.png) 또는 반려동물 시트(pet.png)여야 합니다.',
  'Not found: give its full path': '찾을 수 없습니다. 전체 경로를 입력하세요.',
  'Not found': '찾을 수 없습니다.',
  'Not a file: an image is linked by its own path':
    '파일이 아닙니다. 이미지는 파일 경로로 연결하세요.',
  'Not a folder: a pack is a folder holding assets/furniture, assets/characters or assets/pets':
    '폴더가 아닙니다. 팩은 assets/furniture, assets/characters, assets/pets 중 하나가 있는 폴더여야 합니다.',
  'Not a folder: one furniture is a folder holding its manifest.json':
    '폴더가 아닙니다. 가구는 manifest.json이 있는 폴더여야 합니다.',
  'Not readable ({0})': '읽을 수 없습니다({0}).',
  "A pet's folder: link its pet.png, which is named by the manifest beside it":
    '반려동물 폴더입니다. 안에 있는 pet.png를 연결하세요. 이름은 같은 폴더의 매니페스트에서 가져옵니다.',
  'Not an asset: a file is linked only when it is a PNG image (char_N.png or pet.png)':
    '에셋이 아닙니다. PNG 이미지(char_N.png 또는 pet.png)만 파일로 연결할 수 있습니다.',
  'Neither a character nor a pet: an image is linked as a character sheet (char_N.png) or a pet sheet (pet.png), by its name':
    '캐릭터도 반려동물도 아닙니다. 이미지는 파일 이름에 따라 캐릭터 시트(char_N.png) 또는 반려동물 시트(pet.png)로 연결됩니다.',
  'The list of files does not parse': '파일 목록의 형식을 해석할 수 없습니다.',
  'No files to import': '가져올 파일이 없습니다.',
  'Not a path inside the import: {0}': '가져오는 폴더 안의 경로가 아닙니다: {0}',
  'No size for {0}': '파일 크기 정보가 없습니다: {0}',
  'Two files at {0}': '같은 경로에 파일이 두 개 있습니다: {0}',
  'The list of files is too long': '파일 목록이 너무 깁니다.',
  'More bytes than the list of files says': '전송된 데이터가 파일 목록에 적힌 크기보다 큽니다.',
  'No list of files': '파일 목록이 없습니다.',
  'The upload ended early': '업로드가 중간에 끊겼습니다.',
  'A link inside the import: {0}': '가져오는 폴더 안에 링크가 있습니다: {0}',
  'Not a file: {0}': '파일이 아닙니다: {0}',
  'An import is sent as application/octet-stream':
    '가져올 파일은 application/octet-stream 형식으로 보내야 합니다.',
  "The office couldn't keep it": '사무실에 저장하지 못했습니다.',
  unauthorized: '권한이 없습니다.',
  'forbidden origin': '허용되지 않은 주소에서 보낸 요청입니다.',

  // ── 외부 에셋을 읽을 때 찾은 문제 (furnitureLoader.ts, assetLoader.ts, core/src/furniture/interactive.ts) ──
  'No manifest.json in {0}': '{0}에 manifest.json이 없습니다.',
  'Error reading its furniture: {0}': '가구를 읽는 중 오류가 발생했습니다: {0}',
  'Error reading its characters: {0}': '캐릭터를 읽는 중 오류가 발생했습니다: {0}',
  'Error reading its pets: {0}': '반려동물을 읽는 중 오류가 발생했습니다: {0}',
  'Error reading {0}: {1}': '{0}: 읽는 중 오류가 발생했습니다({1}).',
  'Error loading {0}: {1}': '{0}: 불러오는 중 오류가 발생했습니다({1}).',
  'Error loading character {0}: {1}': '캐릭터 {0}: 불러오는 중 오류가 발생했습니다({1}).',
  'Error loading pet {0}: {1}': '반려동물 {0}: 불러오는 중 오류가 발생했습니다({1}).',
  'Skipping {0} in {1}: its path is outside the folder':
    '{1}의 {0}: 경로가 폴더 밖에 있어 건너뜁니다.',
  'Image not found: {0} in {1}': '{1}에서 이미지를 찾을 수 없습니다: {0}',
  '{0} in {1} is not a PNG': '{1}의 {0}: PNG 파일이 아닙니다.',
  '{0} in {1} is {2}×{3}; its manifest says {4}×{5}':
    '{1}의 {0}: 실제 크기는 {2}×{3}인데 매니페스트에는 {4}×{5}(으)로 적혀 있습니다.',
  'Skipping character {0}: its path is outside the folder':
    '캐릭터 {0}: 경로가 폴더 밖에 있어 건너뜁니다.',
  'Character {0} is not a PNG': '캐릭터 {0}: PNG 파일이 아닙니다.',
  'Character {0} is {1}×{2}; a character sheet is {3}×{4}':
    '캐릭터 {0}: 크기가 {1}×{2}입니다. 캐릭터 시트는 {3}×{4}여야 합니다.',
  'Skipping pet {0}: its path is outside the folder':
    '반려동물 {0}: 경로가 폴더 밖에 있어 건너뜁니다.',
  'Skipping pet {0}: missing manifest.json or pet.png':
    '반려동물 {0}: manifest.json 또는 pet.png가 없어 건너뜁니다.',
  'Skipping pet {0}: its manifest is missing id or name':
    '반려동물 {0}: 매니페스트에 id 또는 name이 없어 건너뜁니다.',
  'Skipping pet {0}: pet.png is {1} bytes (max {2})':
    '반려동물 {0}: pet.png가 {1}바이트로 최대 크기({2}바이트)를 넘어 건너뜁니다.',
  'Skipping pet {0}: pet.png is not a PNG':
    '반려동물 {0}: pet.png가 PNG 파일이 아니어서 건너뜁니다.',
  'Pet {0}: pet.png is {1}×{2}; a pet sheet is {3}×{4}':
    '반려동물 {0}: pet.png 크기가 {1}×{2}입니다. 반려동물 시트는 {3}×{4}여야 합니다.',
  'Pet {0}: the manifest beside pet.png is missing id or name; named {1}':
    '반려동물 {0}: pet.png와 같은 폴더의 매니페스트에 id 또는 name이 없어 이름을 {1}(으)로 정했습니다.',
  'Pet {0}: the manifest beside pet.png does not parse ({1}); named {2}':
    '반려동물 {0}: pet.png와 같은 폴더의 매니페스트를 해석할 수 없어({1}) 이름을 {2}(으)로 정했습니다.',
  '[Furniture] {0}: electronics no longer pair with seats by category; add an interactive block with agentUse "workstation" and a states rule to keep it a workstation':
    '[가구] {0}: 전자 기기는 이제 분류만으로 자리와 연결되지 않습니다. 작업 자리로 계속 쓰려면 agentUse가 "workstation"인 interactive 블록과 states 규칙을 추가하세요.',
  '[Furniture] {0}: interactive block dropped ({1}); it loads as plain furniture':
    '[가구] {0}: interactive 블록을 적용하지 않고 일반 가구로 불러옵니다({1}).',
};
