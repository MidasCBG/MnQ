    // ==========================================
    // 1. 전역 상태 관리
    // ==========================================
    const GRADE_LIST = [
      '초등 1학년', '초등 2학년', '초등 3학년',
      '초등 4학년', '초등 5학년', '초등 6학년',
      '중등·일반'
    ];

    const CATEGORY_GROUPS = {
      general: [
        '시사 상식', '넌센스', '음식', '스포츠',
        '동물·자연', '세계·문화', '역사·위인', '인체·건강',
        '우주·환경', '속담·사자성어', '안전·교통', '예술·음악'
      ],
      curriculum: ['국어', '수학', '사회', '과학', '영어', '예술·체육']
    };

    const SAMPLE_QUIZZES = [
      {
        id: 'quiz_sample_1',
        isSample: true,
        title: '기본 상식 퀴즈',
        grade: '전 학년',
        categories: ['과학', '수학', '시사 상식'],
        updatedAt: '기본 샘플',

        questions: [
          {
            id: 'q1',
            stage: 'main',
            type: 'OX',
            question: '자석의 같은 극(N극과 N극)끼리 가까이 대면 서로 밀어낸다.',
            options: ['O (그렇다)', 'X (아니다)'],
            answerIndex: 0,
            explanation: '같은 극끼리는 서로 밀어내고, 다른 극끼리는 서로 끌어당깁니다.'
          },
          {
            id: 'q2',
            stage: 'main',
            type: '4CHOICE',
            question: '종이 없이 암산해 보세요! 사탕 24개를 4명이 똑같이 나누어 가지면 한 명당 몇 개일까요?',
            options: ['4개', '5개', '6개', '8개'],
            answerIndex: 2,
            explanation: '24 ÷ 4 = 6개입니다.'
          },
          {
            id: 'q3',
            stage: 'revival',
            type: 'OX',
            question: '[패자부활전] 우리나라의 전통 음식인 김치는 배추나 무 등을 소금에 절여 양념해 발효시킨 음식이다.',
            options: ['O (그렇다)', 'X (아니다)'],
            answerIndex: 0,
            explanation: '김치는 우리나라를 대표하는 전통 발효 음식입니다.'
          },
          {
            id: 'q4',
            stage: 'main',
            type: '4CHOICE',
            question: '다음 중 액체인 물이 얼어서 고체가 된 상태는 무엇인가요?',
            options: ['수증기', '얼음', '이슬', '안개'],
            answerIndex: 1,
            explanation: '액체인 물이 차가워져 얼면 고체인 얼음이 됩니다.'
          }
        ]
      }
    ];

    const DEFAULT_USER_PREFS = {
      theme: 'classic', // 'roblox' | 'pokemon' | 'cyber' | 'classic'
      targetSurvivors: 1, // 1 | 2 | 3 | 5 | 0 (0 = 전체 문항 완주)
      allEliminatedRule: 'revive_all', // 'revive_all' | 'void_round' | 'end_game'
      allEliminatedMsgRevive: '😱 전원 탈락! 모두에게 한 번 더 기회를 드립니다! 전원 부활!',
      allEliminatedMsgVoid: '⚡ 전원 오답! 이번 문제는 무효 처리하고 직전 인원 그대로 계속합니다!',
      allEliminatedMsgEnd: '🏁 아쉽게도 전원 탈락하여 퀴즈가 종료되었습니다! 모두 수고했어요!',
      choice4Layout: 'horizontal', // 'horizontal' (가로 4구역) | 'grid2x2' (2x2 배치)
      solveTimeSec: 15,
      countdownSoundStartSec: 5,
      revealMoveTimeSec: 7,
      autoAdvance: false,
      enableRevival: true,
      soundEnabled: true,
      mirrorCamera: true,
      boundaryWidthRatio: 0.035,
      activeMarginRatio: 0.05,
      headBadgeGapPx: 6,
      hudOpacity: 0.92,
      hudX: null,
      hudY: null
    };

    const THEME_CONFIGS = {
      roblox: {
        id: 'roblox',
        name: '로블록스 오비형',
        en: 'Roblox Style',
        displayFont: 'Jua',
        readingFont: 'Gothic A1',
        desc: '블록 스터드 감성과 경쾌한 오비 스테이지 UI',
        badge: '🟩 OBBY STAGE',
        stageBgTop: '#0284c7',
        stageBgBottom: '#0f172a',
        headerClass: 'bg-sky-100/95 border-sky-300 text-sky-950',
        panelClass: 'bg-white/95 border-sky-300 text-slate-900',
        cardClass: 'bg-sky-50 border-sky-400 text-slate-900',
        accentBtn: 'bg-emerald-500 hover:bg-emerald-600 text-slate-950',
        zonePalette: ['rgba(34,197,94,0.24)', 'rgba(239,68,68,0.24)', 'rgba(59,130,246,0.24)', 'rgba(250,204,21,0.24)']
      },
      pokemon: {
        id: 'pokemon',
        name: '포켓몬고 트레이너형',
        en: 'Pokemon GO',
        displayFont: 'Do Hyeon',
        readingFont: 'Nanum Gothic',
        desc: '트레이너 배틀 스타디움 & 몬스터볼 게이지 감성',
        badge: '🔴 TRAINER ARENA',
        stageBgTop: '#065f46',
        stageBgBottom: '#064e3b',
        headerClass: 'bg-rose-100/95 border-rose-300 text-rose-950',
        panelClass: 'bg-white/95 border-rose-300 text-slate-900',
        cardClass: 'bg-rose-50/90 border-rose-400 text-slate-900',
        accentBtn: 'bg-rose-600 hover:bg-rose-700 text-white',
        zonePalette: ['rgba(239,68,68,0.22)', 'rgba(59,130,246,0.22)', 'rgba(16,185,129,0.22)', 'rgba(245,158,11,0.22)']
      },
      cyber: {
        id: 'cyber',
        name: '사이버 아케이드형',
        en: 'Cyber Arena',
        displayFont: 'Black Han Sans',
        readingFont: 'IBM Plex Sans KR',
        desc: '네온 그리드와 미래형 아케이드 e스포츠 연출',
        badge: '⚡ CYBER ARENA',
        stageBgTop: '#1e1b4b',
        stageBgBottom: '#090d16',
        headerClass: 'bg-slate-900/95 border-cyan-500/40 text-cyan-100',
        panelClass: 'bg-slate-900/95 border-cyan-500/40 text-slate-100',
        cardClass: 'bg-indigo-950 text-white border-cyan-400',
        accentBtn: 'bg-cyan-400 hover:bg-cyan-300 text-slate-950',
        zonePalette: ['rgba(6,182,212,0.24)', 'rgba(236,72,153,0.24)', 'rgba(139,92,246,0.24)', 'rgba(163,230,53,0.24)']
      },
      classic: {
        id: 'classic',
        name: '클래식 교실형',
        en: 'Clean Board',
        displayFont: 'Gowun Dodum',
        readingFont: 'Noto Sans KR',
        desc: '눈이 편안하고 가독성이 뛰어난 칠판·화이트보드형',
        badge: '📘 CLEAN BOARD',
        stageBgTop: '#1e293b',
        stageBgBottom: '#0f172a',
        headerClass: 'bg-white/95 border-slate-200 text-slate-900',
        panelClass: 'bg-white border-slate-200 text-slate-900',
        cardClass: 'bg-white border-slate-200 text-slate-900',
        accentBtn: 'bg-blue-600 hover:bg-blue-700 text-white',
        zonePalette: ['rgba(59,130,246,0.18)', 'rgba(168,85,247,0.18)', 'rgba(16,185,129,0.18)', 'rgba(245,158,11,0.18)']
      }
    };

    const isStudentDisplayMode = new URLSearchParams(window.location.search).get('view') === 'student';

    let studentWindow = null;
    let studentWindowWatch = null;
    let cameraRequest = null;
    let audioContext = null;
    const questionReadSeconds = 3;

    function hasStudentWindow() {
      return !isStudentDisplayMode && studentWindow && !studentWindow.closed;
    }

    const state = {
      route: isStudentDisplayMode ? 'play' : 'home', // 'home' | 'library' | 'creator' | 'settings' | 'play'
      settingsTab: 'theme', // 'theme' | 'rules' | 'camera'
      settingsPreviewMode: '4CHOICE', // 'OX' | '4CHOICE'
      quizzes: [],
      selectedQuizId: 'quiz_sample_1',

      creator: {
        mainMode:'manual', editingQuizId:null,
        practiceMode:'selected',
        title: '',
        selectedGrades: ['초등 3학년'], // 다중 선택 가능 (필수)
        mixAllCategories: false,
        selectedCategories: ['수학', '과학'], // 다중 선택 가능 (필수)
        selectedFormats: ['OX', '4CHOICE'], // 'OX' | '4CHOICE' 다중 선택 가능 (필수)
        customTopic: '',
        questionCount: 5,
        isCustomQuestionCount: false,
        materialFileName: '',
        materialText: '',

        draftQuestions: []
      },
      game: {
        ...JSON.parse(JSON.stringify(DEFAULT_USER_PREFS)),
        questionIndex: 0,
        readingTimeLeft: 0,
        phase: 'answering', // 'ready' | 'revival_intro' | 'answering' | 'revealed' | 'all_eliminated_alert' | 'finished'
        paused: false,
        showLiveSettings: false,
        timeLeft: 15,
        revealTimeLeft: 7,
        timerInterval: null,
        revivalTimeout: null,
        specialBannerText: '',
        specialBannerSub: '',
        cameraActive:false,
        videoStream: null,
        animFrameId: null,
        faceDetector: null,
        detectBusy: false,
        lastDetectAt: 0,
        detectedHeads: []
      }
    };

    function readingFontStack(theme) {
      return `"${theme.readingFont}", "Noto Sans KR", "Malgun Gothic", sans-serif`;
    }

    function applyActiveThemeToDocument() {
      const themeId = state.game?.theme || 'classic';
      const theme = THEME_CONFIGS[themeId] || THEME_CONFIGS.classic;
      document.body.classList.remove('theme-roblox', 'theme-pokemon', 'theme-cyber', 'theme-classic');
      document.body.classList.add(`theme-${theme.id}`);
      document.body.style.setProperty('--reading-font', readingFontStack(theme));
      document.body.style.setProperty('--display-font', `"${theme.displayFont}"`);
      if (document.fonts) document.fonts.load(`700 1rem ${readingFontStack(theme)}`, '정답').catch(() => {});

      const navbar = document.getElementById('main-navbar');
      if (navbar) {
        if (isStudentDisplayMode) {
          navbar.classList.add('hidden');
        } else {
          navbar.className = `sticky top-0 z-40 backdrop-blur border-b shadow-sm transition-colors duration-200 ${theme.headerClass}`;
        }
      }
    }

    function broadcastLiveSyncState(timerOnly = false) {
      if (!hasStudentWindow()) return;
      const g = state.game;
      if (timerOnly) {
        studentWindow.postMessage({ type:'mq-timer', timeLeft:g.timeLeft, revealTimeLeft:g.revealTimeLeft, readingTimeLeft:g.readingTimeLeft }, location.origin);
        return;
      }
      const game = Object.fromEntries([
        'theme', 'targetSurvivors', 'choice4Layout', 'solveTimeSec', 'revealMoveTimeSec',
        'mirrorCamera', 'boundaryWidthRatio', 'activeMarginRatio', 'headBadgeGapPx', 'hudOpacity',
        'questionIndex', 'phase', 'paused', 'timeLeft', 'revealTimeLeft', 'readingTimeLeft',
        'specialBannerText', 'specialBannerSub', 'autoAdvance', 'countdownSoundStartSec',
        'enableRevival', 'voteToken','roundResult','survival','hold'
      ].map(key => [key, g[key]]));
      const active=state.quizzes.find(q=>q.id===state.selectedQuizId)||state.quizzes[0];
      const reveal=['revealed','finished','all_eliminated_alert'].includes(g.phase);
      const questions=state.route==='play' ? getActivePlayableQuestions(active).map((q,i)=>
        i===g.questionIndex ? {...q,answerIndex:reveal?q.answerIndex:-1,explanation:reveal?q.explanation:''} : {stage:q.stage}) : [];
      studentWindow.postMessage({type:'mq-state',camera:MnCams.snapshot(),route:state.route,selectedQuizId:active.id,quizzes:[{id:active.id,questions}],game}, location.origin);
    }

    function updateTimerDisplay() {
      displayVotes();
      const g = state.game;
      const timer = document.getElementById('game-timer-badge');
      if (timer) timer.textContent = gameTimerText();
      const countdown = document.getElementById('stage-countdown');
      if (!countdown) return;
      const seconds = g.phase === 'answering' ? g.timeLeft
        : (g.phase === 'revealed' || g.phase === 'all_eliminated_alert') && g.autoAdvance&&!g.survival ? g.revealTimeLeft : 0;
      countdown.hidden = g.paused || seconds <= 0 || seconds > 10;
      countdown.textContent = seconds;
    }

    function gameTimerText() {
      const g = state.game;
      const labels = {
        ready:'문제 제시 대기', reading:`문제 읽기 ${g.readingTimeLeft}초`,
        revival_intro:'패자부활전 안내 중', answering:`남은 시간 ${g.timeLeft}초`,
        hold:'판정 대기',revealed:g.survival?'확정 대기':`정답·이동 ${g.revealTimeLeft}초`, all_eliminated_alert:`다음 문제 ${g.revealTimeLeft}초`,
        finished:'퀴즈 종료'
      };
      return (labels[g.phase] || '') + (g.paused ? ' (일시정지)' : '');
    }

    function sendStudentCommand(action, value) {
      window.opener?.postMessage({ type:'mq-command', action, value }, location.origin);
    }

    function runGameControl(action) {
      if(state.game.phase==='ready'||MnCams.waiting())return;
      if(state.game.survival&&(action==='next'||['hold','revealed','finished'].includes(state.game.phase)))return;
      if (isStudentDisplayMode) {
        sendStudentCommand(action);
        return;
      }
      const actions = { present:presentCurrentQuestion, pause:togglePauseGame, reveal:revealCurrentAnswer, next:goToNextQuestion };
      actions[action]?.();
    }

    function updateGamePref(key, value, shouldRender = true) {
      if (isStudentDisplayMode) {
        sendStudentCommand('pref', { key, value });
        return;
      }
      state.game[key] = value;
      if (key === 'solveTimeSec' && (state.game.phase === 'ready' || state.game.phase === 'answering')) {
        state.game.timeLeft = Number(value);
      }
      if (key === 'revealMoveTimeSec' && state.game.phase === 'revealed') {
        state.game.revealTimeLeft = Number(value);
      }
      saveUserGamePrefs();
      broadcastLiveSyncState();
      if (shouldRender) {
        render();
        if (state.route === 'play') initCameraAndGameLoop();
      }
    }

    function formatSliderValue(key, value) {
      if (key === 'countdownSoundStartSec') return value === 0 ? '소리 끔' : '종료 ' + value + '초 전부터';
      if (key === 'boundaryWidthRatio') return Math.round(value * 1000) / 10 + '%';
      if (key === 'headBadgeGapPx') return value + 'px';
      return value + '초';
    }

    function updateSettingsSlider(input) {
      const key = input.dataset.setting;
      const value = Number(input.value);
      updateGamePref(key, value, false);
      for (const output of input.parentElement.querySelectorAll('[data-slider-value]')) {
        output.textContent = formatSliderValue(key, value);
      }
    }
