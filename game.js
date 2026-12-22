    function unlockGameAudio() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        audioContext ||= new AudioCtx();
        audioContext.resume().catch(() => {});
      } catch (e) {}
    }

    function playToneBeep(freq = 880, duration = 0.12, type = 'sine') {
      if (!state.game.soundEnabled) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = audioContext ||= new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.16, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch (e) {}
    }

    function getActivePlayableQuestions(quiz) {
      const all = quiz.questions || [];
      if (state.game.enableRevival) return all;
      const mainOnly = all.filter(q => q.stage !== 'revival');
      return mainOnly;
    }

    function presentCurrentQuestion() {
      startVoteWindow();
      const quiz = state.quizzes.find(q => q.id === state.selectedQuizId) || state.quizzes[0];
      const questions = getActivePlayableQuestions(quiz);
      const q = questions[state.game.questionIndex] || questions[0];

      state.game.hold='';
      const s=state.game.survival;
      if(s)s.expected=q.stage==='revival'?s.total:s.alive;
      if (state.game.revivalTimeout) {
        clearTimeout(state.game.revivalTimeout);
        state.game.revivalTimeout = null;
      }

      state.game.paused = false;
      state.game.timeLeft = state.game.solveTimeSec;
      state.game.revealTimeLeft = state.game.revealMoveTimeSec;

      if (q && q.stage === 'revival') {
        state.game.phase = 'revival_intro';
        state.game.specialBannerText = '🔥 패자부활전 🔥';
        state.game.specialBannerSub = '탈락한 친구들도 모두 구역 안으로 입장하세요!';
        playToneBeep(523.25, 0.15, 'triangle');
        setTimeout(() => playToneBeep(783.99, 0.25, 'triangle'), 160);
        render();
        initCameraAndGameLoop();
        state.game.revivalTimeout = setTimeout(() => {
          if (state.route === 'play' && state.game.phase === 'revival_intro') {
            beginQuestionReading();
          }
        }, 2800);
      } else {
        beginQuestionReading();
      }
    }

    function beginQuestionReading() {
      state.game.phase = 'reading';
      state.game.readingTimeLeft = questionReadSeconds;
      render();
      initCameraAndGameLoop();
    }

    function revealCurrentAnswer() {
      if (state.game.phase !== 'answering') return;
      const quiz = state.quizzes.find(q => q.id === state.selectedQuizId) || state.quizzes[0];
      const questions = getActivePlayableQuestions(quiz);
      const q = questions[state.game.questionIndex] || questions[0];

        if(!attemptRound(q))return;
        state.game.phase='revealed';
        state.game.paused=false;
        state.game.revealTimeLeft=state.game.revealMoveTimeSec;
        playToneBeep(880,0.18,'triangle');
        render();initCameraAndGameLoop();return;
    }

    function goToNextQuestion(approved=false) {
      if(state.game.survival&&!approved)return;
      const quiz = state.quizzes.find(q => q.id === state.selectedQuizId) || state.quizzes[0];
      const questions = getActivePlayableQuestions(quiz);
      if (state.game.questionIndex < questions.length - 1) {
        state.game.questionIndex += 1;
        presentCurrentQuestion();
      } else {
        state.game.specialBannerText = '🎉 모든 문항 완주 완료!';
        state.game.specialBannerSub = state.game.survival?'최종 생존 '+state.game.survival.alive+'명': '교사가 최종 결과를 확인해 주세요.';
        state.game.phase = 'finished';
        state.game.paused = true;stopCameraAndTimers();
        render();
        initCameraAndGameLoop();
      }
    }

    function togglePauseGame() {
      if(state.game.survival&&['hold','revealed','finished'].includes(state.game.phase))return;
      state.game.paused = !state.game.paused;
      if(state.game.phase==='answering')startVoteWindow();
      render();
      initCameraAndGameLoop();
    }


    function startGameSession(quizId,enrolled=0) {
      if (quizId) state.selectedQuizId = quizId;
      const selected=state.quizzes.find(item=>item.id===state.selectedQuizId);
      if(!selected||!getActivePlayableQuestions(selected).length)return showToast('본 문제를 추가하거나 패자부활전을 켜세요.','warning');
      if(getActivePlayableQuestions(selected).some(q=>!q.question.trim()||q.options.some(v=>!v.trim())||new Set(q.options.map(v=>v.trim())).size!==q.options.length))
        return showToast('빈 질문이나 보기, 중복 보기를 먼저 수정하세요.','warning');
      state.game.survival=enrolled?{total:enrolled,alive:enrolled,expected:enrolled}:null;
      state.game.hold='';startVoteWindow();
      cameraDenied=false;localStep='';studentStep='';
      unlockGameAudio();
      state.game.phase = 'ready';
      state.game.questionIndex = 0;
      state.game.paused = false;
      state.game.timeLeft = state.game.solveTimeSec;
      state.game.revealTimeLeft = state.game.revealMoveTimeSec;
      navigate('play');
      initCameraAndGameLoop();
    }

    function openStudentWindow() {
      if (hasStudentWindow()) {
        studentWindow.focus();
        return;
      }
      unlockGameAudio();
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'student');
      url.searchParams.set('ui', '1.4.3');
      const popup = window.open(url.toString(), 'MoveAndQuizStudentWindow', 'width=1280,height=800');
      if (!popup) {
        showToast('팝업이 차단되었습니다. 브라우저에서 팝업을 허용해 주세요.', 'warning');
        return;
      }
      studentWindow = popup;
      if (state.route === 'play') {
        stopGameCamera();
        render();
        initCameraAndGameLoop();
      }
      clearInterval(studentWindowWatch);
      studentWindowWatch = setInterval(() => {
        if (hasStudentWindow()) return;
        clearInterval(studentWindowWatch);
        studentWindow = null;studentStep='';cameraDenied=false;MnCams.clear();resetVotes();
        if (state.route === 'play') {
          render();
          initCameraAndGameLoop();
        }
      }, 500);
    }


    function startGameTimer() {
      if (state.game.timerInterval) clearInterval(state.game.timerInterval);
      const g = state.game;
      g.timerInterval = setInterval(() => {
        if (state.route !== 'play' || g.paused || MnCams.waiting()) return;
        if (g.phase === 'reading') {
          if (--g.readingTimeLeft <= 0) {
            startVoteWindow();g.phase = 'answering';
            playToneBeep(660, 0.19, 'triangle');
            render();
            initCameraAndGameLoop();
            return;
          }
        } else if (g.phase === 'answering') {
          if (--g.timeLeft <= 0) {
            revealCurrentAnswer();
            return;
          }
          if (g.timeLeft <= g.countdownSoundStartSec) {
            playToneBeep(g.timeLeft <= 3 ? 1046.5 : 784, 0.1, 'sine');
          }
        } else if ((g.phase === 'revealed' || g.phase === 'all_eliminated_alert') && g.autoAdvance&&!g.survival) {
          if (--g.revealTimeLeft <= 0) {
            goToNextQuestion();
            return;
          }
        } else {
          return;
        }
        updateTimerDisplay();
        broadcastLiveSyncState(true);
      }, 1000);
    }
