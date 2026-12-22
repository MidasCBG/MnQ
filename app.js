    function render() {
      applyActiveThemeToDocument();
      MnDrive.badge();
      for(const [selector,text] of [['[data-nav=library]',mqLabel.library],['[data-nav=creator]',mqLabel.create]]){
        const button=document.querySelector(selector);
        if(button&&button.textContent!==text)button.textContent=text;
      }
      broadcastLiveSyncState();


      document.querySelectorAll('.nav-btn').forEach(btn => {
        const active = btn.getAttribute('data-nav') === state.route;
        if(active)btn.setAttribute("aria-current","page");else btn.removeAttribute("aria-current");
        btn.className = active
          ? 'nav-btn px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition bg-blue-600 text-white shadow-sm'
          : 'nav-btn px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition bg-slate-100 hover:bg-slate-200 text-slate-700';
        if (btn.dataset.nav === 'settings') btn.classList.add('settings-nav');
      });

      const main = document.getElementById('app-main');
      if (!main) return;

      if (state.route === 'home') main.innerHTML = renderHomeScreen();
      else if (state.route === 'library') main.innerHTML = renderLibraryScreen();
      else if (state.route === 'creator') main.innerHTML = renderCreatorScreen();
      else if (state.route === 'settings') main.innerHTML = renderSettingsScreen();
      else if (state.route === 'play') main.innerHTML = renderPlayScreen();
      else main.innerHTML = '<p class="p-8 text-center font-bold">전자칠판용 창입니다. 이 창을 전자칠판으로 옮긴 뒤 교사 PC에서 퀴즈를 시작하세요.</p>';

      MnCams.mount();watchBoard();
      if(!isStudentDisplayMode && ['home','library','creator'].includes(state.route))main.insertAdjacentHTML('afterbegin',storageNotice());
    }

    window.addEventListener('message', event => {
      if (event.origin !== location.origin || !event.data) return;
      const msg = event.data;
      if (isStudentDisplayMode) {
        if (event.source !== window.opener) return;
        if(msg.type==='mq-mirror'){MnCams.applyMirror(msg);return}
        if(msg.type==='mq-scan'){MnCams.list();return}
        if (msg.type === 'mq-timer') {
          const { timeLeft, revealTimeLeft, readingTimeLeft } = msg;
          Object.assign(state.game, { timeLeft, revealTimeLeft, readingTimeLeft });
          updateTimerDisplay();
        } else if (msg.type === 'mq-state') {
          if (msg.route !== 'play') stopCameraAndTimers();
          state.route = msg.route === 'play' ? 'play' : 'waiting';
          if(msg.route!=='play')cameraDenied=false;
          else if(msg.game.phase==='ready'&&state.game.voteToken!==msg.game.voteToken){stopGameCamera();cameraDenied=false;}
          MnCams.sync(msg.camera);
          state.quizzes = msg.quizzes;
          state.selectedQuizId = msg.selectedQuizId;
          const localHudOpacity = state.game.hudOpacity;
          if(state.game.voteToken!==msg.game.voteToken||state.game.phase!==msg.game.phase)resetVotes();
          Object.assign(state.game, msg.game);
          if (state.game.adjustedLocalHud) state.game.hudOpacity = localHudOpacity;
          render();
          initCameraAndGameLoop();
        }
        return;
      }

      if (!hasStudentWindow() || event.source !== studentWindow) return;
      if(msg.type==='mq-devices'){MnCams.receive(msg);return}
      if(msg.type==='mq-people'){receivePeople(msg);return}
      if(msg.type==='mq-camera'){
        if(state.route==='play'&&state.game.voteToken===msg.token&&
           (Object.hasOwn(cameraMessages,msg.step)||['ok','manual'].includes(msg.step))){
          studentStep=msg.step;displayVotes();checkCameraStart();
        }
        return;
      }
      if(msg.type==='mq-counts'){
        if(msg.token===state.game.voteToken)recordVote(msg.frame,true);
        return;
      }
      if (msg.type === 'mq-ready') {
        resetVotes();
        broadcastLiveSyncState();
      } else if (msg.type === 'mq-command' && state.route === 'play') {
        const { action, value } = msg;
        if(action==='mirror'){MnCams.flip();return}
        if (action === 'pref') {
          const bounds = { solveTimeSec:[5, 90], countdownSoundStartSec:[0, 20], revealMoveTimeSec:[2, 60] };
          if (value?.key === 'autoAdvance' && typeof value.value === 'boolean') {
            updateGamePref('autoAdvance', value.value);
          } else if (typeof value?.value === 'number' && Number.isFinite(value.value) && Object.hasOwn(bounds, value.key)) {
            const [min, max] = bounds[value.key];
            updateGamePref(value.key, Math.min(max, Math.max(min, value.value)), false);
            updateTimerDisplay();
          }
        } else if (['present', 'pause', 'reveal', 'next'].includes(action)) {
          runGameControl(action);
        }
      }
    });

    window.addEventListener('DOMContentLoaded', () => {
      if(!isStudentDisplayMode)loadPersistedData();
      if (isStudentDisplayMode) {
        state.route = 'waiting';
        window.opener?.postMessage({ type:'mq-ready' }, location.origin);
      }
      render();
    });
