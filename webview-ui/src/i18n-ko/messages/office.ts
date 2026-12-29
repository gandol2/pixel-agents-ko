/**
 * "Floor 3"처럼 번호만 붙는 이름. `Floor {0}` 패턴으로 두면 곡 이름("Floor 34 Plaza")이나
 * 대화 제목("Floor plan …")까지 잡히므로 번호가 붙은 완성형만 키로 만든다.
 */
const numbered = (english: string, korean: string): Record<string, string> =>
  Object.fromEntries(
    Array.from({ length: 40 }, (_, i) => [`${english} ${i + 1}`, `${korean} ${i + 1}`]),
  );

/** 영어 원문 → 한국어. 형식은 ../translate.ts, 용어는 docs/ko/glossary.md 참고. */
export const office: Readonly<Record<string, string>> = {
  // 알림 창, 화면 위 안내
  'Replace the current layout? Unsaved edits will be lost.':
    '현재 사무실 배치를 바꿀까요? 저장하지 않은 변경 사항은 사라집니다.',
  'Invalid layout file.': '올바른 사무실 배치 파일이 아닙니다.',
  'Failed to read or parse layout file.': '사무실 배치 파일을 읽거나 해석하지 못했습니다.',
  'Rotate (R)': '회전 (R)',
  'View only': '보기 전용',
  '👻 Ghost': '👻 유령',
  '👻 Ghost {0}': '👻 유령 {0}',
  'Paste into the terminal:': '터미널에 붙여 넣기:',
  'Arrow keys': '방향 키',
  'Launch {0} in': '{0!} 실행 위치',

  // 저장, 되돌리기
  Save: '저장',
  Undo: '실행 취소',
  Redo: '다시 실행',
  Edit: '편집',
  Copy: '복사',
  Copied: '복사됨',
  More: '더보기',
  Delete: '삭제',
  'Undo (Ctrl+Z)': '실행 취소 (Ctrl+Z)',
  'Redo (Ctrl+Y)': '다시 실행 (Ctrl+Y)',
  'Save layout': '사무실 배치 저장',
  Reset: '초기화',
  'Reset to last saved layout': '마지막으로 저장한 사무실 배치로 되돌리기',
  'Reset?': '초기화할까요?',
  Yes: '예',
  No: '아니요',
  "Undo {0}'s edit": '{0!}의 편집 실행 취소',
  "Undo agent {0}'s edit": '에이전트 {0}의 편집 실행 취소',
  "Restore the layout from before this agent's edit":
    '이 에이전트가 편집하기 전의 사무실 배치로 되돌리기',

  // 왼쪽 위 단추
  'Hide conversations': '대화 숨기기',
  'Show conversations': '대화 보기',
  'Zoom in (Ctrl+Scroll)': '확대 (Ctrl+스크롤)',
  'Zoom out (Ctrl+Scroll)': '축소 (Ctrl+스크롤)',

  // 에이전트 이름표
  'Needs approval': '승인 필요',
  'Waiting for input': '답변 대기',
  Idle: '쉬는 중',
  Subtask: '하위 작업',
  LEAD: '팀장',
  'Close agent': '에이전트 닫기',
  '{0}% context left ({1}k of {2}k tokens used)': '컨텍스트 {0}% 남음 (토큰 {2}k 중 {1}k 사용)',

  // 가구 이름표
  'Close shell': '셸 닫기',
  'An agent': '에이전트',
  '{0} works here': '{0!}의 자리',
  Free: '비어 있음',
  Busy: '사용 중',
  Home: '홈',

  // 음악
  'Pause music': '음악 일시 정지',
  'Play music': '음악 재생',
  'Next tune': '다음 곡',
  'Music settings': '음악 설정',
  'Mood and song code': '분위기와 곡 코드',
  'Show music player': '음악 플레이어 보기',
  'Swipe up for music': '위로 밀면 음악',
  Mood: '분위기',
  'Song code': '곡 코드',
  'Paste a song code': '곡 코드 붙여 넣기',
  'Song code to play': '재생할 곡 코드',
  Play: '재생',
  'Not a song code. They look like TOWN-5-8F3A21C0.':
    '곡 코드가 아닙니다. TOWN-5-8F3A21C0 같은 형식입니다.',
  'Bring it back from Settings.': '설정에서 다시 표시할 수 있습니다.',
  'Hide player': '플레이어 숨기기',
  'Music volume': '음악 음량',
  'Mute music': '음악 음소거',
  'Unmute music': '음악 음소거 해제',
  Mute: '음소거',
  Unmute: '음소거 해제',
  Auto: '자동',
  Town: '마을',
  Route: '여행길',
  Lab: '연구소',
  Night: '밤',
  Orbit: '우주 궤도',
  Rain: '비',
  Dawn: '새벽',
  Arcade: '오락실',

  // 사무실 편집: 도구
  Furniture: '가구',
  'Place furniture': '가구 놓기',
  Floor: '바닥',
  'Paint floor tiles': '바닥 타일 칠하기',
  Walls: '벽',
  'Paint walls (click to toggle)': '벽 칠하기 (클릭하면 세우거나 없앰)',
  Pets: '반려동물',
  'Place pets': '반려동물 놓기',
  Areas: '구역',
  "Define folder-bound areas — agents spawn in their folder's area":
    '폴더와 연결된 구역 지정. 에이전트가 자기 폴더의 구역에 나타납니다',
  Erase: '지우기',
  'Erase tiles to void': '타일을 지워 빈 공간으로 만들기',
  'More: Export Layout, Import Layout': '더보기: 사무실 배치 내보내기, 가져오기',
  '<0/>Export Layout': '<0/>사무실 배치 내보내기',
  '<0/>Import Layout': '<0/>사무실 배치 가져오기',

  // 사무실 편집: 바닥과 벽
  'Copy floor pattern + color from existing tile': '기존 타일의 바닥 무늬와 색상 복사',
  'Copy wall kind + color from an existing wall': '기존 벽의 종류와 색상 복사',
  Select: '선택',
  'Select a floor section (touching tiles of one pattern and color) to restyle it all at once':
    '무늬와 색상이 같은 이어진 바닥을 선택해 한꺼번에 바꾸기',
  'Select a wall section (touching walls of one kind and color) to restyle it all at once':
    '종류와 색상이 같은 이어진 벽을 선택해 한꺼번에 바꾸기',
  'Adjust floor color': '바닥 색상 조절',
  'Adjust wall color': '벽 색상 조절',
  'Click a {0} to select its section': '{0} 클릭: 이어진 부분 전체 선택',
  'Click a floor to select its section': '바닥을 클릭하면 이어진 부분이 모두 선택됩니다',
  'Click a wall to select its section': '벽을 클릭하면 이어진 부분이 모두 선택됩니다',
  Color: '색상',
  Contrast: '대비',
  ...numbered('Floor', '바닥'),
  ...numbered('Wall', '벽'),
  Plain: '기본',
  Brick: '벽돌',
  'Wood planks': '나무판자',
  Stone: '석재',
  Wainscot: '하단 장식 패널',
  'Office panel': '사무실 패널',
  'Glass partition': '유리 칸막이',
  'Half panel': '낮은 패널',
  Cubicle: '큐비클 칸막이',

  // 사무실 편집: 구역
  "Paint areas on the map, then assign workspace folders. Agents will sit in their folder's area.":
    '사무실에 구역을 칠한 다음 작업 공간 폴더를 지정하세요. 에이전트가 자기 폴더의 구역에 앉습니다.',
  'No areas yet — add one above': '아직 구역이 없습니다. 이름을 입력해 추가하세요',
  'Area name…': '구역 이름…',
  'Add Area': '구역 추가',
  'Add a new Area': '새 구역 추가',
  'Area color': '구역 색상',
  'Color too close to {0}': '{0} 구역과 색이 비슷합니다',
  '{0} — double-click to rename': '{0} (두 번 클릭해 이름 변경)',
  'Remove area': '구역 제거',
  'No folders mapped': '연결된 폴더 없음',
  'Unmap folder': '폴더 연결 해제',
  'Add folder…': '폴더 추가…',
  'All folders already mapped': '모든 폴더가 이미 연결됨',
  'Map a folder…': '폴더 연결…',

  // 사무실 편집: 카펫, 가구, 반려동물
  Carpet: '카펫',
  'Paint carpets': '카펫 깔기',
  'Adjust carpet main + accent colors': '카펫의 주 색상과 보조 색상 조절',
  'Adjust color for new furniture': '새로 놓을 가구의 색상 조절',
  'Copy carpet variant + colors from existing tile (P)': '기존 타일의 카펫 종류와 색상 복사 (P)',
  'Copy furniture type from placed item': '놓여 있는 가구의 종류 복사',
  Main: '주 색상',
  Accent: '보조 색상',
  ...numbered('Carpet', '카펫'),
  ...numbered('Pet', '반려동물'),
  Desks: '책상',
  Chairs: '의자',
  Storage: '수납',
  Tech: '전자기기',
  Decor: '장식',
  Wall: '벽',
  Misc: '기타',

  // 기본 가구 이름 (public/assets/furniture/*/manifest.json)
  Bin: '휴지통',
  Bookshelf: '책장',
  Cactus: '선인장',
  Clock: '시계',
  Coffee: '커피',
  'Coffee Table': '커피 테이블',
  'Cushioned Bench': '쿠션 벤치',
  'Cushioned Chair': '쿠션 의자',
  Desk: '책상',
  'Double Bookshelf': '넓은 책장',
  'Hanging Plant': '걸이 화분',
  'Large Painting': '큰 그림',
  'Large Plant': '큰 식물',
  Plant: '식물',
  Pot: '빈 화분',
  'Small Painting': '작은 그림',
  'Small Table': '작은 테이블',
  Sofa: '소파',
  Table: '테이블',
  Whiteboard: '화이트보드',
  'Wooden Bench': '나무 벤치',
  'Wooden Chair': '나무 의자',

  // 외부 에셋 가져오기 한도
  'Too large: an import holds at most {0} MB':
    '용량이 너무 큽니다. 한 번에 최대 {0}MB까지 가져올 수 있습니다',
  'Too many files: an import holds at most {0}':
    '파일이 너무 많습니다. 한 번에 최대 {0}개까지 가져올 수 있습니다',
};
