/** 영어 원문 → 한국어. 형식은 ../translate.ts, 용어는 docs/ko/glossary.md 참고. */
export const settings: Readonly<Record<string, string>> = {
  // 공용 버튼과 이름
  Save: '저장',
  Done: '완료',
  Name: '이름',
  Remove: '제거',
  Copy: '복사',
  Settings: '설정',
  Delete: '삭제',
  Cancel: '취소',
  Reset: '초기화',
  Close: '닫기',
  Back: '뒤로',
  Add: '추가',
  Open: '열기',
  'Starting...': '시작하는 중...',
  'Read more': '자세히 보기',
  'Close agent': '에이전트 닫기',
  'Remove {0}': '{0} 제거',

  // 색 고르기
  Hue: '색조',
  Saturation: '채도',
  Brightness: '밝기',
  Contrast: '대비',
  Colorize: '색 입히기',
  'Toggle colorize mode': '색 입히기 켜기/끄기',
  'Copy color from another item — click one in the office':
    '다른 항목의 색 복사: 사무실에서 하나를 클릭하세요',
  'Reset to default': '기본값으로 초기화',

  // 버전 안내
  "What's New in v{0}": 'v{0}의 새로운 기능',
  Contributors: '기여자',
  '<0/>View on GitHub': '<0/>GitHub에서 보기',
  '<0/>Join our Discord!': '<0/>Discord에 참여하세요!',
  'Updated to v{0}!': 'v{0} 업데이트 완료!',
  "See what's new": '새로운 기능 보기',
  "See what's new!": '새로운 기능을 확인하세요!',
  // 변경 내역(changelogData.ts)은 화면에 현재 버전만 나온다.
  Features: '새 기능',
  Fixes: '수정',
  'Pixel Office MCP: agents you launch can see the office, rearrange it, launch helpers and message each other':
    'Pixel Office MCP: 실행한 에이전트가 사무실을 살펴보고, 배치를 바꾸고, 도우미를 실행하고, 서로 메시지를 주고받을 수 있습니다',
  'A hands-on tutorial: the greeter becomes a real agent and shows you around':
    '직접 해 보는 튜토리얼: 안내 캐릭터가 실제 에이전트가 되어 사무실을 안내합니다',
  'Worktrees: launch an agent into a branch of its own, tidied up when it leaves':
    'Worktree: 에이전트를 전용 브랜치에서 실행하고, 에이전트가 떠나면 정리합니다',
  'PCs open a shell on the host, and furniture can say how it reacts':
    'PC에서 호스트 컴퓨터의 셸을 열 수 있고, 가구마다 반응 방식을 정할 수 있습니다',
  'The Intro is a dialog box, and signs Claude Code in when it needs it':
    '첫 안내가 대화 상자로 바뀌었고, 필요하면 Claude Code 로그인까지 도와줍니다',
  'Eight new wall sets, and select whole sections or several items at once':
    '새 벽 세트 8종 추가, 구획 전체나 여러 항목을 한 번에 선택 가능',
  'Send files to a terminal by dropping, attaching or pasting them':
    '파일을 끌어다 놓거나 첨부하거나 붙여 넣어 터미널로 보낼 수 있습니다',
  'A Settings window: permission mode, chime volume, agent labels, MCP tool groups':
    '설정 창: 승인 방식, 알림음 크기, 에이전트 이름표, MCP 도구 그룹',
  'Agents follow a typed /resume, and a broken state file is never saved over':
    '직접 입력한 /resume을 에이전트가 따라가며, 손상된 상태 파일을 덮어쓰지 않습니다',
  'An agent whose response broke off is told to continue':
    '응답이 중간에 끊긴 에이전트에게 계속하라고 알려 줍니다',
  'The Pixel Office MCP, the tutorial, Worktrees, PC shells, the Intro, walls and Settings':
    'Pixel Office MCP, 튜토리얼, Worktree, PC 셸, 첫 안내, 벽, 설정',

  // 디버그 화면
  'Debug View': '디버그 화면',
  'Needs approval': '승인 필요',
  '{0}s ago': '{0}초 전',
  '{0}m ago': '{0}분 전',
  '{0}h ago': '{0}시간 전',
  'just now': '방금',
  never: '없음',
  'Agent #{0}': '에이전트 #{0}',
  '<0/>Waiting for input': '<0/>답변 대기',
  '<0/> | Lines: {0} | Last data: {1}': '<0/> | 줄 수: {0} | 마지막 데이터: {1!}',
  'JSONL connected': 'JSONL 연결됨',
  'JSONL not found': 'JSONL 없음',
  'Project dir does not exist: {0}': '프로젝트 폴더가 없습니다: {0}',
  'File has data ({0} bytes) but 0 lines parsed. Possible format issue.':
    '파일에 데이터가 있지만({0}바이트) 해석된 줄이 없습니다. 형식 문제일 수 있습니다.',

  // 설정 창의 분류
  'Settings categories': '설정 분류',
  General: '일반',
  Sound: '소리',
  Agents: '에이전트',
  Labels: '이름표',
  'Agent Labels': '에이전트 이름표',
  'External assets': '외부 에셋',
  Help: '도움말',
  About: '정보',

  // 정보
  Website: '웹사이트',
  'Version {0}': '버전 {0}',
  "Thank you for using Pixel Agents! It was created by Pablo De Lucca and is being developed with the help of the community. We hope you enjoy playing it, and we're open to any feedback.":
    'Pixel Agents를 사용해 주셔서 감사합니다! Pablo De Lucca가 만들었고 커뮤니티의 도움으로 계속 개발하고 있습니다. 즐겁게 사용하시길 바라며, 어떤 의견이든 환영합니다.',
  'Pixel Agents links': 'Pixel Agents 링크',

  // 에이전트 이름표
  LEAD: '팀장',
  Active: '작업 중',
  'Editing App.tsx': 'App.tsx 편집 중',
  'Permission Request': '승인 요청',
  'Waiting for Input': '답변 대기',
  'No label at rest while {0}.': "'{0!}' 상태에서는 평소에 이름표가 보이지 않습니다.",
  'The resting label has nothing to show.': '평소 이름표에 표시할 항목이 없습니다.',
  'Preview Status': '미리 볼 상태',
  Hovered: '가리킬 때',
  'At rest': '평소',
  'Show agent labels when:': '평소에도 이름표를 표시할 상태:',
  'Agent Is Working': '에이전트 작업 중',
  'Waiting for Permission': '승인 대기',
  'Turn Is Done': '차례 완료',
  'Status Dot': '상태 점',
  'Team Role': '팀 역할',
  Activity: '활동',
  Directory: '폴더',
  Branch: '브랜치',
  'Context Gauge': '컨텍스트 게이지',
  Small: '작게',
  Normal: '보통',
  Large: '크게',
  'Show Permission Bubble': '승인 요청 말풍선 표시',
  'The “…” speech bubble over an agent that asks for permission.':
    '승인을 요청하는 에이전트 위에 “…” 말풍선을 띄웁니다.',
  'Resting Parts': '평소 표시 항목',
  'None chosen: an agent shows no label at rest.':
    '선택한 항목이 없어 평소에는 이름표가 보이지 않습니다.',
  'What a label shows at rest.': '평소 이름표에 표시할 항목입니다.',
  'Hovered Parts': '가리킬 때 표시 항목',
  'What a label shows while its character is hovered or selected.':
    '캐릭터를 마우스로 가리키거나 선택했을 때 이름표에 표시할 항목입니다.',
  'Label Size': '이름표 크기',
  "The size of every label's text, sub-agents' included.":
    '하위 에이전트를 포함한 모든 이름표의 글자 크기입니다.',
  'Resting Opacity': '평소 불투명도',
  'How faint a label is at rest.': '평소 이름표를 얼마나 흐리게 표시할지 정합니다.',
  'Reset Agent Labels': '에이전트 이름표 초기화',
  'Back to the defaults: no label at rest, every part, normal size, 75%, the permission bubble on.':
    '기본값으로 되돌립니다: 평소 이름표 없음, 모든 항목, 보통 크기, 75%, 승인 요청 말풍선 켬.',

  // 에이전트
  'Permission Mode': '승인 방식',
  'How much the agents launched from the office ask before they act.':
    '사무실에서 실행한 에이전트가 작업하기 전에 얼마나 확인을 받을지 정합니다.',
  Ask: '매번 확인',
  Auto: '자동',
  Skip: '확인 안 함',
  'Save Sent Files To': '보낸 파일 저장 위치',
  "Where files dropped on a terminal are saved on the host. Empty: Pixel Agents' own folder, where they are deleted after 7 days. A folder you choose is never cleaned.":
    '터미널에 끌어다 놓은 파일을 호스트 컴퓨터의 어디에 저장할지 정합니다. 비워 두면 Pixel Agents 전용 폴더에 저장되고 7일 뒤 삭제됩니다. 직접 지정한 폴더의 파일은 자동으로 삭제하지 않습니다.',
  "Pixel Agents' own folder": 'Pixel Agents 전용 폴더',

  // 외부 에셋
  'Copy files or a folder into the office.': '파일이나 폴더를 사무실로 복사합니다.',
  Files: '파일',
  Folder: '폴더',
  Import: '가져오기',
  'Import Asset': '에셋 가져오기',
  // 숫자는 따로 그려지므로 앞부분(Sending)만으로도 찾는다.
  Sending: '보내는 중',
  'Sending {0}%': '보내는 중 {0}%',
  'Imported {0}.': "'{0}' 에셋을 가져왔습니다.",
  'Not imported: {0}': '가져오지 못했습니다: {0!}',
  'An imported asset is already named {0}. Replace it?':
    "'{0}'(이)라는 이름으로 가져온 에셋이 이미 있습니다. 바꿀까요?",
  Replace: '바꾸기',
  'Nothing to import': '가져올 항목이 없습니다',
  'Not allowed from this page': '이 페이지에서는 허용되지 않습니다',
  'Too large to import': '너무 커서 가져올 수 없습니다',
  'The office could not keep it': '사무실에 저장하지 못했습니다',
  'The connection to the office broke': '사무실과의 연결이 끊어졌습니다',
  'Character {0}': '캐릭터 {0}',
  'Read where it lives on the host; removing it only forgets it, the files stay.':
    '호스트 컴퓨터의 원래 위치에서 읽습니다. 제거하면 연결만 해제되고 파일은 남습니다.',
  "The office's own copy on the host; removing it deletes the copy.":
    '호스트 컴퓨터에 보관된 사무실 전용 복사본입니다. 제거하면 복사본이 삭제됩니다.',
  'Use a folder or an image where it is on the host.':
    '호스트 컴퓨터에 있는 폴더나 이미지를 옮기지 않고 그대로 사용합니다.',
  'Link Asset': '에셋 연결',
  'Not linked: {0}': '연결하지 못했습니다: {0!}',
  'Full path on the host': '호스트 컴퓨터의 전체 경로',
  'Reload All Assets': '모든 에셋 다시 불러오기',
  "Read every asset's files again, so an edit reaches the office without a restart.":
    '모든 에셋의 파일을 다시 읽어, 다시 시작하지 않아도 수정한 내용을 사무실에 반영합니다.',
  Reload: '다시 불러오기',
  'Reload {0}': '{0} 다시 불러오기',
  'No external assets yet.': '아직 외부 에셋이 없습니다.',
  'Loaded nothing': '불러온 항목 없음',
  "Removing it deletes the office's copy of {0}.":
    "제거하면 사무실에 보관된 '{0}' 복사본이 삭제됩니다.",
  'linked pack': '연결한 팩',
  'linked furniture': '연결한 가구',
  'linked image': '연결한 이미지',
  'imported pack': '가져온 팩',
  'imported furniture': '가져온 가구',
  'imported image': '가져온 이미지',
  // "2 furniture · 1 character · 3 pets": 숫자 사이의 글자는 조각으로 표시된다.
  furniture: '가구',
  character: '캐릭터',
  characters: '캐릭터',
  pet: '반려동물',
  '{0} character': '캐릭터 {0}개',
  '{0} characters': '캐릭터 {0}개',
  '{0} pet': '반려동물 {0}마리',
  '{0} pets': '반려동물 {0}마리',
  pets: '반려동물',
  'furniture ·': '가구 ·',
  'character ·': '캐릭터 ·',
  'characters ·': '캐릭터 ·',
  '{0} furniture': '가구 {0}개',
  '{0} furniture · {1} character': '가구 {0}개 · 캐릭터 {1}개',
  '{0} furniture · {1} characters': '가구 {0}개 · 캐릭터 {1}개',
  '{0} furniture · {1} pet': '가구 {0}개 · 반려동물 {1}마리',
  '{0} furniture · {1} pets': '가구 {0}개 · 반려동물 {1}마리',
  '{0} character · {1} pet': '캐릭터 {0}개 · 반려동물 {1}마리',
  '{0} character · {1} pets': '캐릭터 {0}개 · 반려동물 {1}마리',
  '{0} characters · {1} pet': '캐릭터 {0}개 · 반려동물 {1}마리',
  '{0} characters · {1} pets': '캐릭터 {0}개 · 반려동물 {1}마리',
  '{0} furniture · {1} character · {2} pet': '가구 {0}개 · 캐릭터 {1}개 · 반려동물 {2}마리',
  '{0} furniture · {1} character · {2} pets': '가구 {0}개 · 캐릭터 {1}개 · 반려동물 {2}마리',
  '{0} furniture · {1} characters · {2} pet': '가구 {0}개 · 캐릭터 {1}개 · 반려동물 {2}마리',
  '{0} furniture · {1} characters · {2} pets': '가구 {0}개 · 캐릭터 {1}개 · 반려동물 {2}마리',

  // 일반
  'Watch All Sessions': '모든 세션 보기',
  "Bring in sessions started anywhere on this machine, not only in the office's folders.":
    '사무실에 등록된 폴더뿐 아니라 이 컴퓨터 어디에서든 시작한 세션을 모두 불러옵니다.',
  'Display Headless as Ghosts': '외부 세션을 반투명하게',
  'Draw agents the office has no terminal for (sessions it brought in from elsewhere) see-through.':
    '사무실에 터미널이 없는 에이전트(다른 곳에서 불러온 세션)를 반투명하게 표시합니다.',
  'Show Start Directory': '시작 폴더 표시',
  'Show Workspace Folders': '작업 공간 폴더 표시',
  'List the folder Pixel Agents was started in among the Directories to launch into.':
    'Pixel Agents를 시작한 폴더를 에이전트를 실행할 폴더 목록에 표시합니다.',
  "List this window's workspace folders among the Directories to launch into.":
    '이 창의 작업 공간 폴더를 에이전트를 실행할 폴더 목록에 표시합니다.',
  'Show Areas': '구역 표시',
  'Tint each Area of the office in its colour, not only while editing Areas.':
    '구역을 편집할 때뿐 아니라 평소에도 사무실의 각 구역을 지정된 색으로 표시합니다.',

  // 도움말
  'Replay the Intro': '첫 안내 다시 보기',
  'The first-run tour again, its choices starting from what is on now.':
    '처음 실행할 때 나온 안내를 다시 봅니다. 선택 항목은 현재 설정에서 시작합니다.',
  Replay: '다시 보기',
  'Open Sessions Folder': '세션 폴더 열기',
  "The folder where Claude Code keeps this workspace's conversations.":
    'Claude Code가 이 작업 공간의 대화를 보관하는 폴더입니다.',
  "Each agent's diagnostics (its transcript, its hooks) over the office.":
    '에이전트별 진단 정보(대화 기록, 훅)를 사무실 위에 표시합니다.',
  'Replay the Tutorial': '튜토리얼 다시 보기',
  "The tutorial can't start here right now.": '지금은 여기에서 튜토리얼을 시작할 수 없습니다.',
  'One of your characters shows you around the office, as a real Claude Code agent.':
    '내 캐릭터 중 하나가 실제 Claude Code 에이전트가 되어 사무실을 안내합니다.',

  // Pixel Office MCP
  'Let agents launched here see and act on the office: its agents, layout, characters and Directories.':
    '여기에서 실행한 에이전트가 사무실의 에이전트, 배치, 캐릭터, 폴더를 보고 조작할 수 있게 합니다.',
  'Set all': '모두 설정',
  'Put every tool group at read-only (agents look, change nothing) or full.':
    '모든 도구 그룹을 읽기 전용(보기만 하고 변경하지 않음) 또는 전체 허용으로 설정합니다.',
  Off: '끔',
  'Read-only': '읽기 전용',
  Full: '전체 허용',
  Custom: '직접 설정',
  '{0} tools': '{0!} 도구',
  'Tools<0/>': '도구<0/>',
  Changes: '변경',
  Reads: '읽기',

  // Claude Code
  'Instant Detection (Hooks)': '즉시 감지(훅)',
  'Claude Code tells the office what its agents do as they do it, instead of the office reading their transcripts. Adds entries to ~/.claude/settings.json.':
    '사무실이 대화 기록을 읽는 대신, Claude Code가 에이전트의 활동을 실시간으로 사무실에 알려 줍니다. ~/.claude/settings.json에 항목을 추가합니다.',
  'Could not install the hooks: Claude Code’s settings file was left as it was.':
    '훅을 설치하지 못했습니다. Claude Code 설정 파일은 바뀌지 않았습니다.',
  'Could not remove the hooks: they are still in Claude Code’s settings file.':
    '훅을 제거하지 못했습니다. Claude Code 설정 파일에 그대로 남아 있습니다.',
  'Usage Bars': '사용량 막대',
  "Your {0} plan's usage left, top-left of the office. Read through your status line.":
    '{0} 요금제의 남은 사용량을 사무실 왼쪽 위에 표시합니다. 상태 표시줄(status line)을 통해 읽습니다.',

  // 소리
  'Music Player': '음악 플레이어',
  "The office radio's player, at the foot of the office. Kept per browser.":
    '사무실 아래쪽에 라디오 플레이어를 표시합니다. 브라우저마다 따로 저장됩니다.',
  'Sound Notifications': '소리 알림',
  'A chime when an agent finishes its turn or needs you. On, you choose its volume and the moments it plays at.':
    '에이전트가 차례를 마치거나 사용자의 응답이 필요할 때 알림음을 울립니다. 켜면 소리 크기와 울릴 때를 고를 수 있습니다.',
  'Chime Volume': '알림음 크기',
  'How loud the chime is. It plays once at the new volume when you let go.':
    '알림음의 크기입니다. 손을 떼면 바뀐 크기로 한 번 울립니다.',
  'Turn Done': '차례 완료',
  'Chime when an agent finishes its turn.': '에이전트가 차례를 마치면 알림음을 울립니다.',
  'Chime when an agent stops to wait for your answer.':
    '에이전트가 멈추고 답변을 기다리면 알림음을 울립니다.',
  'Chime when an agent asks for permission to use a tool.':
    '에이전트가 도구 사용 승인을 요청하면 알림음을 울립니다.',

  // 사용량 막대. 화면에서는 숫자가 따로 그려져 "Weekly · resets in"까지가 한 조각이다.
  Weekly: '주간',
  '5-hour': '5시간',
  'Weekly · resets in': '주간 · 초기화까지',
  '5-hour · resets in': '5시간 · 초기화까지',
  'Weekly · resets in <1m': '주간 · 1분 이내 초기화',
  '5-hour · resets in <1m': '5시간 · 1분 이내 초기화',
  '{0} · resets in {1}d {2}h': '{0!} · 초기화까지 {1}일 {2}시간',
  '{0} · resets in {1}d': '{0!} · 초기화까지 {1}일',
  '{0} · resets in {1}h {2}m': '{0!} · 초기화까지 {1}시간 {2}분',
  '{0} · resets in {1}h': '{0!} · 초기화까지 {1}시간',
  '{0} · resets in {1}m': '{0!} · 초기화까지 {1}분',
  '{0} · reset since the last report': '{0!} · 마지막 보고 이후 초기화됨',
  '{0} · no data yet': '{0!} · 아직 데이터 없음',
  'resets in <1m': '1분 이내 초기화',
  'resets in {0}d {1}h': '초기화까지 {0}일 {1}시간',
  'resets in {0}d': '초기화까지 {0}일',
  'resets in {0}h {1}m': '초기화까지 {0}시간 {1}분',
  'resets in {0}h': '초기화까지 {0}시간',
  'resets in {0}m': '초기화까지 {0}분',
  'reset since the last report': '마지막 보고 이후 초기화됨',
  'no data yet': '아직 데이터 없음',
  '{0} usage. {1}': '{0} 사용량. {1!}',
  '{0}: {1} left, {2}.': '{0!}: {1} 남음, {2!}.',
  '{0}: {1} left, {2}. {3}: {4} left, {5}.': '{0!}: {1} 남음, {2!}. {3!}: {4} 남음, {5!}.',
  'Updates once a {0} session replies': '{0} 세션이 응답하면 업데이트됩니다',
  'Updated just now': '방금 업데이트됨',
  'Updated {0} ago': '{0} 전에 업데이트됨',
  'Updated {0}d {1}h ago': '{0}일 {1}시간 전에 업데이트됨',
  'Updated {0}d ago': '{0}일 전에 업데이트됨',
  'Updated {0}h {1}m ago': '{0}시간 {1}분 전에 업데이트됨',
  'Updated {0}h ago': '{0}시간 전에 업데이트됨',
  'Updated {0}m ago': '{0}분 전에 업데이트됨',
};
