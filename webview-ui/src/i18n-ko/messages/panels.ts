/** 영어 원문 → 한국어. 형식은 ../translate.ts, 용어는 docs/ko/glossary.md 참고. */

/**
 * 개수와 명사("3 files", Count·count()가 만든다). "{0} files" 같은 패턴은 대화 제목처럼
 * 사용자가 쓴 글의 끝에도 걸리므로, 숫자마다 정확한 키로 만든다.
 */
const MAX_COUNTED = 999;
const NOUNS = [
  ['file', '파일'],
  ['uncommitted file', '커밋하지 않은 파일'],
  ['commit', '커밋'],
] as const;

function counted(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [english, korean] of NOUNS) {
    for (let n = 0; n <= MAX_COUNTED; n++) {
      out[`${n} ${english}${n === 1 ? '' : 's'}`] = `${korean} ${n}개`;
    }
  }
  return out;
}

/** Worktree 행의 상태, 크기, 변경, 커밋을 " · "로 이은 줄(WorktreeList). 크기가 있는 쪽이 먼저다. */
const WORKTREE_STATES = {
  running: '실행 중',
  kept: '폴더 있음',
  parked: '브랜치만 있음',
  'needs a decision': '결정 필요',
};

function worktreeDetails(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [state, stateKo] of Object.entries(WORKTREE_STATES)) {
    for (const size of [true, false]) {
      for (const change of ['', 'change', 'changes']) {
        for (const commit of ['', 'commit', 'commits']) {
          const english = [state];
          const korean = [stateKo];
          let i = 0;
          if (size) {
            english.push(`{${i}}`);
            korean.push(`{${i++}}`);
          }
          if (change) {
            english.push(`{${i}} ${change}`);
            korean.push(`변경 {${i++}}개`);
          }
          if (commit) {
            english.push(`{${i}} ${commit}`);
            korean.push(`커밋 {${i}}개`);
          }
          out[english.join(' · ')] = korean.join(' · ');
        }
      }
    }
  }
  return out;
}

export const panels: Readonly<Record<string, string>> = {
  ...counted(),
  ...worktreeDetails(),

  // 공통 버튼
  Save: '저장',
  Cancel: '취소',
  Delete: '삭제',
  Remove: '제거',
  Copy: '복사',
  Back: '뒤로',
  OK: '확인',
  Files: '파일',
  Settings: '설정',
  Menu: '메뉴',
  'Close menu': '메뉴 닫기',
  'Loading…': '불러오는 중…',
  'Delete {0}': '{0!} 삭제',
  'Delete {0} file': '파일 {0}개 삭제',
  'Delete {0} files': '파일 {0}개 삭제',
  'Edit {0}': '{0!} 편집',
  'Remove {0}': '{0} 제거',
  'Add {0}': '{0} 추가',

  // 에이전트 카드와 연결 상태
  'Agent {0}': '에이전트 {0}',
  'Agent {0} · worktree {1}': '에이전트 {0} · Worktree {1}',
  'Close agent': '에이전트 닫기',
  '{0}% context left': '컨텍스트 {0}% 남음',
  'Connecting…': '연결 중…',
  'Reconnecting…': '다시 연결 중…',
  Disconnected: '연결 끊김',
  // 상태 점의 aria-label
  idle: '쉬는 중',
  working: '작업 중',
  attention: '확인 필요',
  disconnected: '연결 끊김',

  // 하단 메뉴와 실행 창
  'Terminal unavailable on this server.': '이 서버에서는 터미널을 쓸 수 없습니다.',
  'Terminal unavailable': '터미널을 쓸 수 없음',
  'New agent': '새 에이전트',
  'Launch agent': '에이전트 실행',
  Roster: '캐릭터 목록',
  'Hide roster': '캐릭터 목록 숨기기',
  'Launch an agent as one of your characters, or edit them':
    '캐릭터를 골라 에이전트를 실행하거나 캐릭터를 편집합니다',
  Layout: '사무실 배치',
  'Edit office layout': '사무실 배치 편집',
  '<0/>New': '<0/>추가',
  'Add a new character': '새 캐릭터 추가',
  'Edit character': '캐릭터 편집',
  'Launch as {0}': '{0} 캐릭터로 실행',
  'Launch as {0} in {1}': '{1}에서 {0} 캐릭터로 실행',
  'Show all {0} characters of {1}': '{1}의 캐릭터 {0}명 모두 보기',
  'Show all': '모두 보기',
  '+ Directory': '+ 폴더',
  'Choose default characters': '기본 캐릭터 선택',
  'Edit directory': '폴더 편집',
  'Launch in a new worktree': '새 Worktree에서 실행',
  host: '호스트',

  // 폴더 대화상자
  'Directory Characters': '폴더 캐릭터',
  'Edit Directory': '폴더 편집',
  'Add Directory': '폴더 추가',
  '<0/>Add Directory': '<0/>폴더 추가',
  'Name<0/>': '이름<0/>',
  'Project name': '프로젝트 이름',
  'Path<0/>': '경로<0/>',
  'Recent working directories': '최근 작업한 폴더',
  Areas: '구역',
  Characters: '캐릭터',
  Priority: '우선순위',
  Random: '무작위',
  'Add a default character': '기본 캐릭터 추가',
  'Agents launched here wear the first one not in the office; once all are, someone no one is wearing.':
    '이 폴더에서 실행한 에이전트는 목록 앞에서부터 사무실에 없는 캐릭터를 씁니다. 모두 사무실에 있으면 아무도 쓰지 않는 다른 캐릭터를 씁니다.',
  'Agents launched here wear a random one not in the office; once all are, someone no one is wearing.':
    '이 폴더에서 실행한 에이전트는 목록에서 사무실에 없는 캐릭터를 무작위로 골라 씁니다. 모두 사무실에 있으면 아무도 쓰지 않는 다른 캐릭터를 씁니다.',
  'None: agents launched here wear a random character no one is wearing.':
    '없음: 이 폴더에서 실행한 에이전트는 아무도 쓰지 않는 캐릭터를 무작위로 골라 씁니다.',
  Worktrees: 'Worktree',
  'Worktrees<0/>': 'Worktree<0/>',
  'Default base': '기본 시작 지점',
  'Current commit': '현재 커밋',
  "Start from the main checkout's current commit (unpushed work included)":
    '원래 폴더의 현재 커밋에서 시작합니다(푸시하지 않은 작업 포함)',
  'Latest from origin': 'origin의 최신 커밋',
  'Fetch origin and start from its default branch (the current commit if that fails)':
    'origin을 가져와(fetch) 기본 브랜치에서 시작합니다(실패하면 현재 커밋에서 시작)',
  'Branch prefix<0/>': '브랜치 접두사<0/>',
  'e.g. feature/': '예: feature/',
  "Gitignored files listed in .worktreeinclude are copied in; folders in Claude Code's worktree.symlinkDirectories are linked.":
    '.gitignore로 제외된 파일 중 .worktreeinclude에 적힌 파일은 복사됩니다. Claude Code의 worktree.symlinkDirectories에 있는 폴더는 링크로 연결됩니다.',

  // 새 Worktree
  'New worktree': '새 Worktree',
  'New worktree in {0}': '{0}에 새 Worktree 만들기',
  'Reading branches…': '브랜치를 읽는 중…',
  'Start from': '시작 지점',
  'Branches shown': '표시할 브랜치',
  'Filter branches': '브랜치 검색',
  'No branch matches.': '일치하는 브랜치가 없습니다.',
  'Origin is fetched first, so it starts from the latest {0}.':
    '먼저 origin을 가져오므로(fetch) 최신 {0}에서 시작합니다.',
  Launch: '실행',
  'Hide {0} branches': '{0!} 브랜치 숨기기',
  'Show {0} branches': '{0!} 브랜치 보기',
  local: '로컬',
  current: '현재',
  detached: '분리됨',
  'Give the worktree a name.': 'Worktree 이름을 입력하세요.',
  'At most {0} characters.': '최대 {0}자까지 쓸 수 있습니다.',
  'Use letters, digits, ".", "_" and "-", starting with a letter or digit.':
    '영문자, 숫자, ".", "_", "-"만 쓸 수 있고, 영문자나 숫자로 시작해야 합니다.',
  '"{0}" can\'t be a branch name.': '"{0}"은(는) 브랜치 이름으로 쓸 수 없습니다.',
  'A branch named {0} already exists.': '{0} 브랜치가 이미 있습니다.',
  "Couldn't create the worktree": 'Worktree를 만들지 못했습니다',
  'No agent was launched.': '에이전트가 실행되지 않았습니다.',

  // Worktree에 남은 변경 사항
  'You have {0}': '{0!}가 있습니다',
  'in <0/>{0}': '위치: <0/>{0}',
  'What to do with them': '남은 파일 처리 방법',
  'Commit to branch': '브랜치에 커밋',
  'Saved on branch {0}; the worktree folder is deleted to free up space.':
    '{0} 브랜치에 저장하고, 공간 확보를 위해 Worktree 폴더는 삭제합니다.',
  'Leave as is': '그대로 두기',
  'Leave uncommitted, the worktree folder stays, you can resume anytime later.':
    '커밋하지 않고 Worktree 폴더를 남겨 둡니다. 나중에 언제든 이어서 할 수 있습니다.',
  'Delete changes': '변경 사항 삭제',
  'Discard worktree entirely.': 'Worktree 전체를 버립니다.',
  'Delete <0/> for good?': '<0/>를 영구 삭제할까요?',

  // 대화 목록과 Worktree 목록
  Conversations: '대화',
  'Recent conversations': '최근 대화',
  Recent: '최근',
  'By Directory': '폴더별',
  'See all': '모두 보기',
  'Show {0} more': '{0}개 더 보기',
  'No conversations': '대화 없음',
  'No history yet': '아직 기록이 없습니다',
  'The conversations with your agents will show up here.':
    '에이전트와 나눈 대화가 여기에 표시됩니다.',
  'Go to "{0}"': '"{0}" 대화로 이동',
  'Resume "{0}"': '"{0}" 이어 하기',
  'Worktree {0}': 'Worktree {0}',
  'Search conversations': '대화 검색',
  '<0/>Search conversations': '<0/>대화 검색',
  'Search {0}': '{0}에서 검색',
  'Search every Directory': '모든 폴더에서 검색',
  'Searching…': '검색 중…',
  'No conversation matches.': '일치하는 대화가 없습니다.',
  'No conversations yet.': '아직 대화가 없습니다.',
  'Loading more…': '더 불러오는 중…',
  'Made by {0}': '{0}에서 만듦',
  'Made by the CLI': 'CLI에서 만듦',
  "CLI's": 'CLI 생성',
  "Claude Code's": 'Claude Code 생성',
  'Go to the agent in {0}': '{0}의 에이전트로 이동',
  'Resume the latest conversation in {0}': '{0}의 최근 대화 이어 하기',
  'Remove its folder and branch': '폴더와 브랜치 제거',
  'Remove its folder and branch: {0}': '폴더와 브랜치 제거: {0}',
  'Remove its folder': '폴더 제거',
  'Remove its folder: {0}': '폴더 제거: {0}',
  'Delete its branch': '브랜치 삭제',
  'Delete its branch: {0}': '브랜치 삭제: {0}',
  'Delete branch': '브랜치 삭제',
  'Delete {0} and <0/> merged nowhere else?':
    '{0} 브랜치와, 다른 곳에 병합되지 않은 <0/>를 삭제할까요?',
  'Remove the folder and branch {0}, losing <0/> and <1/> for good?':
    '폴더와 {0} 브랜치를 제거할까요? <0/>와 <1/>가 영구히 사라집니다.',
  'Remove the folder and branch {0}, losing <0/> for good?':
    '폴더와 {0} 브랜치를 제거할까요? <0/>가 영구히 사라집니다.',

  // 터미널과 PC 셸
  'Drag to resize': '드래그하여 크기 조절',
  'Hide terminal': '터미널 숨기기',
  'Show terminal': '터미널 보기',
  'Show office': '사무실 보기',
  'No agent terminals yet': '아직 에이전트 터미널이 없습니다',
  'Tap + in the bar below to launch one': '아래 막대의 +를 눌러 에이전트를 실행하세요',
  'Click to dismiss': '클릭하면 닫힙니다',
  'Shell in {0}': '셸: {0!}',
  'Close shell': '셸 닫기',
  'Open the shell in': '셸을 열 폴더',
  'Open shell in': '셸을 열 폴더',
  'A command is still running': '명령이 아직 실행 중입니다',
  '<0/> is still running in this shell.': '이 셸에서 <0/> 명령이 아직 실행 중입니다.',
  'Something may still be running in this shell.':
    '이 셸에서 아직 실행 중인 작업이 있을 수 있습니다.',
  'Deleting this PC closes its shell and stops it.':
    '이 PC를 삭제하면 셸이 닫히고 실행도 중단됩니다.',
  'Closing the shell stops it.': '셸을 닫으면 실행도 중단됩니다.',
  'Keep Running': '계속 실행',
  'Close Shell and Delete': '셸 닫고 삭제',
  'Close Shell': '셸 닫기',
  "Couldn't open the shell": '셸을 열지 못했습니다',
  'Sending {0}…': '{0} 보내는 중…',
  // 여러 파일이 실패하면 " · "로 이어진다. 이 키가 아래 키보다 먼저 있어야 한다.
  "{0} · Couldn't send {1}: {2}": '{0!} · {1} 전송 실패: {2!}',
  "Couldn't send {0}: {1}": '{0} 전송 실패: {1!}',
  'too large': '파일이 너무 큽니다',
  'not allowed from this page': '이 페이지에서는 허용되지 않습니다',
  'this terminal is gone': '터미널이 이미 닫혔습니다',
  'the server could not save it': '서버가 파일을 저장하지 못했습니다',
  'the upload did not go through': '업로드하지 못했습니다',
  'Drop to send to this agent': '여기에 놓으면 이 에이전트에게 보냅니다',
  'Show in {0}': '{0!}에서 보기',
  'File Explorer': '파일 탐색기',
  'the file manager': '파일 관리자',
  'Copy as text': '텍스트로 복사',
  Paste: '붙여넣기',
  '[process exited with code {0}]': '[프로세스가 종료되었습니다. 코드 {0}]',
  'Attach file': '파일 첨부',
};
