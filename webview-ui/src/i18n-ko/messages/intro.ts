/** 영어 원문 → 한국어. 형식은 ../translate.ts, 용어는 docs/ko/glossary.md 참고. */
export const intro: Readonly<Record<string, string>> = {
  // 안내 창의 단계 제목(스크린 리더용)과 공통 버튼
  'First, get Claude Code': '먼저 Claude Code 설치하기',
  'Sign in to Claude Code': 'Claude Code에 로그인하기',
  'Pick what to turn on': '사용할 기능 고르기',
  "Hooks couldn't be installed": '훅을 설치하지 못했습니다',
  Continue: '계속',
  Back: '뒤로',
  Next: '다음',
  Close: '닫기',
  'Close the Intro': '안내 닫기',
  "Let's Go": '시작하기',
  'Join our Discord<0/>': 'Discord 참여하기<0/>',

  // 안내 캐릭터의 대사: 한 줄(배열의 원소) 전체가 키다
  "Hi, I'm {0}. Welcome to Pixel Agents!":
    '안녕하세요, 제 이름은 {0}! Pixel Agents에 오신 걸 환영해요!',
  'Welcome to Pixel Agents!': 'Pixel Agents에 오신 걸 환영해요!',
  'In this office, your AI agents become tiny pixel characters.':
    '이 사무실에서는 AI 에이전트가 작은 픽셀 캐릭터로 변해요.',
  "They type at their desks while they work, wander off when they're done, and speak up when they need you.":
    '일할 때는 책상에서 타자를 치고, 일이 끝나면 이리저리 돌아다니고, 도움이 필요하면 말을 걸어요.',
  'Hi again!': '또 만났네요!',
  "We currently only support Claude Code, and I couldn't find it installed on this computer. Install it with this command, then press Continue.":
    "지금은 Claude Code만 지원하는데, 이 컴퓨터에서 찾지 못했어요. 이 명령으로 설치한 다음 '계속'을 눌러 주세요.",
  'For more info, visit <0/>': '자세한 내용은 <0/>에서 볼 수 있습니다.',
  'Pick what to turn on. You can change any of these later in Settings.':
    '사용할 기능을 골라 주세요. 나중에 설정에서 언제든 바꿀 수 있어요.',
  "We've added a new feature, and I wanted to ask if you'd like to use it.":
    '새 기능이 생겼어요. 한번 써 볼까요?',
  "Hi again! We've added a new feature, and I wanted to ask if you'd like to use it.":
    '또 만났네요! 새 기능이 생겼어요. 한번 써 볼까요?',
  "We've added some new features, and I wanted to ask if you'd like to use them.":
    '새 기능이 몇 가지 생겼어요. 한번 써 볼까요?',
  "Hi again! We've added some new features, and I wanted to ask if you'd like to use them.":
    '또 만났네요! 새 기능이 몇 가지 생겼어요. 한번 써 볼까요?',
  'You can change it later in Settings.': '나중에 설정에서 바꿀 수 있어요.',
  'You can change any of these later in Settings.': '모두 나중에 설정에서 바꿀 수 있어요.',
  "You're all set!": '준비가 다 됐어요!',
  "I'm sorry, for some reason hooks couldn't be installed.":
    '죄송해요, 어떤 이유에서인지 훅을 설치하지 못했어요.',
  'The office will watch your sessions the slower way instead. Everything still works, and you can retry any time from Settings!':
    '대신 조금 느린 방식으로 세션을 지켜볼게요. 기능은 모두 그대로 쓸 수 있고, 설정에서 언제든 다시 시도할 수 있어요!',
  'Questions, ideas, or pixel art to show off? Come hang out in our Discord.':
    '질문이나 아이디어, 자랑하고 싶은 픽셀 아트가 있나요? 저희 Discord에 놀러 오세요.',
  'As a little reminder, if you have questions, ideas, or pixel art to show off, you can come hang out in our Discord!':
    '한 번 더 알려 드려요. 질문이나 아이디어, 자랑하고 싶은 픽셀 아트가 있으면 저희 Discord에 놀러 오세요!',
  'Enjoy your new office!': '새 사무실에서 즐거운 시간 보내세요!',
  "We hope you're enjoying your office!": '사무실에서 즐겁게 지내고 있길 바라요!',

  // 로그인 단계
  'Checking whether Claude Code is signed in...':
    'Claude Code에 로그인되어 있는지 확인하고 있어요...',
  'Claude Code is signed in. On we go!': 'Claude Code에 로그인했어요. 그럼 계속 가 볼게요!',
  "I opened Claude's sign-in page in your browser. Press Authorize there and I'll take it from here.":
    '브라우저에 Claude 로그인 페이지를 열었어요. 거기서 승인(Authorize)을 누르면 나머지는 제가 할게요.',
  "Press authorize on Claude's sign-in page, then paste the code it gives you here.":
    'Claude 로그인 페이지에서 승인(Authorize)을 누른 다음, 표시되는 코드를 여기에 붙여 넣어 주세요.',
  "It seems this computer isn't signed in to Claude Code yet. Sign in and I'll show you the rest!":
    '이 컴퓨터는 아직 Claude Code에 로그인되어 있지 않은 것 같아요. 로그인하면 나머지를 보여 드릴게요!',
  'Sign-in code': '로그인 코드',
  'Paste the code from the sign-in page': '로그인 페이지에 표시된 코드 붙여 넣기',
  'Checking...': '확인 중...',
  Finish: '완료',
  'Open Sign-In Page': '로그인 페이지 열기',
  'Start Over': '처음부터 다시',
  'Starting...': '시작하는 중...',
  'Sign In': '로그인',
  'Use API Account': 'API 계정 사용',
  'Check Again': '다시 확인',

  // 기능 고르기 단계
  'Usage bars': '사용량 막대',
  'Live updates': '실시간 업데이트',
  "With everything off, your agents only show up after a delay and the office can't give you its tour. Sure?":
    '모두 끄면 에이전트가 늦게 나타나고 사무실 안내도 받을 수 없습니다. 계속할까요?',
  'Continue Anyway': '그래도 계속',
  'Choose Again': '다시 고르기',
  'Setting up...': '설정하는 중...',

  // 불러오는 화면
  'Loading the office<0/>': '사무실을 불러오는 중<0/>',

  // 배치 초기화 안내
  'We owe you an apology!': '사과드릴 일이 있어요!',
  "We've just migrated to fully open-source assets, all built from scratch with love. Unfortunately, this means your previous layout had to be reset.":
    '처음부터 정성껏 새로 만든 완전한 오픈 소스 에셋으로 교체했습니다. 안타깝게도 이 과정에서 이전 사무실 배치를 초기화해야 했습니다.',
  "We're really sorry about that.": '정말 죄송합니다.',
  'The good news? This was a one-time thing, and it paves the way for some genuinely exciting updates ahead.':
    '좋은 소식도 있습니다. 초기화는 이번 한 번뿐이고, 덕분에 앞으로 정말 기대되는 업데이트를 선보일 수 있게 되었습니다.',
  'Stay tuned, and thanks for using Pixel Agents!':
    '앞으로도 기대해 주세요. Pixel Agents를 이용해 주셔서 감사합니다!',
  'Got it': '확인',

  // 튜토리얼 권유
  "The tutorial can't start here right now.": '지금은 여기에서 튜토리얼을 시작할 수 없습니다.',
  "Sorry, I can't show you around just now! Try Settings → Replay the Tutorial later.":
    "죄송해요, 지금은 안내해 드릴 수 없어요! 나중에 설정 → '튜토리얼 다시 보기'에서 시도해 주세요.",
  'Try Again': '다시 시도',
  'Taking a Seat...': '자리에 앉는 중...',
  'Yes, please!': '네, 좋아요!',
  'No, thanks': '아니요, 괜찮아요',

  // 튜토리얼 목록
  Guide: '가이드',
  Tutorial: '튜토리얼',
  'Tutorial complete!': '튜토리얼 완료!',
  '{0} of {1} done': '{1}개 중 {0}개 완료',
  'Show quests': '퀘스트 보기',
  'Hide quests': '퀘스트 숨기기',
  'Quit the tutorial and close its session?': '튜토리얼을 그만두고 세션을 닫을까요?',
  'Keep Playing': '계속하기',
  Quit: '그만두기',
  'Skip Quest': '건너뛰기',
  'Quit Tutorial': '튜토리얼 그만두기',
  'Create your first character': '첫 캐릭터 만들기',
  'Open the roster (the arrow beside +), press + New, dress them up, and Save.':
    "캐릭터 목록(+ 옆의 화살표)을 열고 '+ 추가'를 누른 다음, 캐릭터를 꾸미고 저장하세요.",
  'Add a project': '프로젝트 추가하기',
  'Press + and add a folder you work in as a Directory, so agents can start there.':
    '+를 누르고 작업하는 폴더를 추가하세요. 에이전트가 그 폴더에서 시작할 수 있습니다.',
  'Put an agent to work': '에이전트에게 일 맡기기',
  'Press + and pick a Directory: a real Claude Code agent starts there and takes a desk.':
    '+를 누르고 폴더를 고르세요. 진짜 Claude Code 에이전트가 그 폴더에서 시작해 책상에 앉습니다.',
  'Make the office yours': '내 취향대로 사무실 꾸미기',
  'Press Layout, change anything you like (paint a floor, move a desk, add a plant), and Save.':
    "'사무실 배치'를 누르고 원하는 대로 바꾼 다음(바닥 칠하기, 책상 옮기기, 식물 놓기 등) 저장하세요.",
};
