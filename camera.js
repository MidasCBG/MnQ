let cameraGeneration=0, cameraDenied=false;
    // ==========================================
    // 10. 실시간 카메라·머리 위 공중 뱃지 & 게임 루프
    // ==========================================
    function stopCameraAndTimers() {
      if (state.game.timerInterval) {
        clearInterval(state.game.timerInterval);
        state.game.timerInterval = null;
      }
      if (state.game.revivalTimeout) {
        clearTimeout(state.game.revivalTimeout);
        state.game.revivalTimeout = null;
      }
      if (state.game.animFrameId) {
        cancelAnimationFrame(state.game.animFrameId);
        state.game.animFrameId = null;
      }
      stopGameCamera();
    }

    function stopGameCamera() {
      if(bodyMode.status==='loading'||state.game.detectBusy||bodyMode.status==='error')closeBodyMode();
      bodyMode.slow=0;
      MnCams.clear();cameraGeneration++;localStep='';studentStep='';clearTimeout(frameDeadline);resetVotes();
      cameraRequest=null;
      state.game.detectedHeads=[];
      state.game.detectBusy=false;
      state.game.lastDetectAt=0;
      if (state.game.videoStream) {
        state.game.videoStream.getTracks().forEach(t => t.stop());
        state.game.videoStream = null;
      }
      state.game.cameraActive = false;
    }


    async function toggleSettingsPreviewCamera() {
      if (state.game.cameraActive) {
        stopCameraAndTimers();
        render();
        initSettingsCameraPreview();
        return;
      }
      if(localStep==='permission')return;
      if (navigator.mediaDevices?.getUserMedia) {
        localStep='permission';
        const generation=++cameraGeneration;
        try {
          const stream = await navigator.mediaDevices.getUserMedia({video:MnCams.options(),audio:false});
          if(generation!==cameraGeneration||state.route!=='settings'||state.settingsTab!=='camera'){
            stream.getTracks().forEach(t=>t.stop());return;
          }
          state.game.videoStream = stream;
          state.game.cameraActive = true;MnCams.connected(stream);
          useLocalDetector();
          render();
          initSettingsCameraPreview();
          showToast('설정 미리보기 카메라가 켜졌습니다.', 'success');
        } catch (err) {
          if(generation!==cameraGeneration)return;
          localStep='';MnCams.list();showToast('브라우저의 카메라 사용 권한과 연결 상태를 확인해 주세요.', 'warning');
        }
      }
    }

    async function initSettingsCameraPreview() {
      syncCameraOverlay();
      const canvas = document.getElementById('settings-preview-canvas');
      const video = document.getElementById('settings-preview-video');
      if (!canvas) return;
      if (state.game.cameraActive && state.game.videoStream && video) {
        video.srcObject = state.game.videoStream;
        try { await video.play(); } catch (e) {}
      }
      if(!canvas.isConnected||state.route!=='settings'||state.settingsTab!=='camera')return;

      // 설정 미리보기 내 교사 조작 리모컨 드래그
      const sHud = document.getElementById('settings-hud-preview');
      const sHandle = document.getElementById('settings-hud-drag-handle');
      const sBox = document.getElementById('settings-preview-box');
      if (sHud && sHandle && sBox) {
        let dragOff = null;
        sHandle.onpointerdown = (e) => {
          const r = sHud.getBoundingClientRect();
          dragOff = { dx: e.clientX - r.left, dy: e.clientY - r.top };
          sHandle.setPointerCapture?.(e.pointerId);
        };
        sHandle.onpointermove = (e) => {
          if (!dragOff) return;
          const br = sBox.getBoundingClientRect();
          const nx = Math.min(Math.max(8, br.width - sHud.offsetWidth - 8), Math.max(8, e.clientX - br.left - dragOff.dx));
          const ny = Math.min(Math.max(8, br.height - sHud.offsetHeight - 8), Math.max(8, e.clientY - br.top - dragOff.dy));
          sHud.style.right = 'auto';
            sHud.style.bottom = 'auto';
          sHud.style.left = `${nx}px`;
          sHud.style.top = `${ny}px`;
          state.game.hudX = Math.round(nx);
          state.game.hudY = Math.round(ny);
        };
        sHandle.onpointerup = () => {
          if (dragOff) {
            dragOff = null;
            saveUserGamePrefs();
          }
        };
      }

      if (state.game.animFrameId) cancelAnimationFrame(state.game.animFrameId);
      const previewLoop = () => {
        displayVotes();
        if (state.route !== 'settings' || state.settingsTab !== 'camera') return;
        const optCount = state.settingsPreviewMode === 'OX' ? 2 : 4;
        renderStageCanvasFrame(canvas, video, optCount, -1, false);
        state.game.animFrameId = requestAnimationFrame(previewLoop);
      };
      state.game.animFrameId = requestAnimationFrame(previewLoop);
    }


    async function connectGameCamera(video) {
      if(!video || cameraDenied)return;
      if(!navigator.mediaDevices?.getUserMedia){
        cameraDenied=true;reportCamera('denied');return;
      }
      const g = state.game;
      if (!g.videoStream && !cameraRequest) {
        const generation=cameraGeneration;
        reportCamera('permission');
        cameraRequest = (async()=>navigator.mediaDevices.getUserMedia({video:MnCams.options(),audio:false}))()
          .then(stream => {
            if (generation!==cameraGeneration || state.route !== 'play' || !document.getElementById('game-video') || hasStudentWindow()) {
              stream.getTracks().forEach(track => track.stop());
              return;
            }
            g.videoStream = stream;
            g.cameraActive = true;MnCams.connected(stream);
            useLocalDetector();
          }).catch(() => {
            if(generation!==cameraGeneration)return;
            cameraDenied=true;MnCams.list();
            g.cameraActive=false;
            reportCamera('denied');
          }).finally(() => { if(generation===cameraGeneration)cameraRequest = null; });
      }
      if (cameraRequest) await cameraRequest;
      if (g.videoStream && video.isConnected && !hasStudentWindow()) {
        video.srcObject = g.videoStream;
        await video.play().catch(() => {});
      }
    }

    function initCameraAndGameLoop() {
      const g = state.game;
      if (g.animFrameId) cancelAnimationFrame(g.animFrameId);
      if (state.route !== 'play') return;
      if (!isStudentDisplayMode&&g.phase!=='ready') startGameTimer();
      updateTimerDisplay();

      const canvas = document.getElementById('game-canvas');
      const video = document.getElementById('game-video');
      if (!canvas) return;
      if(g.phase!=='finished')connectGameCamera(video);else stopGameCamera();

      // 교사 조작 리모컨(HUD) 드래그 이동 처리
      const hudEl = document.getElementById('teacher-control-hud');
      const hudHandle = document.getElementById('teacher-hud-drag-handle');
      const stageBox = document.getElementById('play-stage-box');
      if (hudEl && hudHandle && stageBox) {
        let hudDragOffset = null;
        hudHandle.onpointerdown = (e) => {
          const hudRect = hudEl.getBoundingClientRect();
          hudDragOffset = {
            dx: e.clientX - hudRect.left,
            dy: e.clientY - hudRect.top
          };
          hudHandle.setPointerCapture?.(e.pointerId);
        };
        hudHandle.onpointermove = (e) => {
          if (!hudDragOffset) return;
          const boxRect = stageBox.getBoundingClientRect();
          const maxX = Math.max(8, boxRect.width - hudEl.offsetWidth - 8);
          const maxY = Math.max(8, boxRect.height - hudEl.offsetHeight - 8);
          const nx = Math.min(maxX, Math.max(8, e.clientX - boxRect.left - hudDragOffset.dx));
          const ny = Math.min(maxY, Math.max(8, e.clientY - boxRect.top - hudDragOffset.dy));
          hudEl.style.right = 'auto';
          hudEl.style.bottom = 'auto';
          hudEl.style.left = `${nx}px`;
          hudEl.style.top = `${ny}px`;
          fitBoardText();
          state.game.hudX = Math.round(nx);
          state.game.hudY = Math.round(ny);
        };
        hudHandle.onpointerup = () => {
          if (hudDragOffset) {
            hudDragOffset = null;
            saveUserGamePrefs();
          }
        };
      }


      const drawLoop = () => {
        displayVotes();
        if (state.route !== 'play' || !canvas.isConnected) return;
        const quiz = state.quizzes.find(q => q.id === state.selectedQuizId) || state.quizzes[0];
        const questions = getActivePlayableQuestions(quiz);
        const q = questions[state.game.questionIndex] || questions[0];
        if (!q) return;
        const isRev = ['revealed', 'all_eliminated_alert', 'finished'].includes(state.game.phase);
        renderStageCanvasFrame(canvas, video, q.options.length, q.answerIndex, isRev);
        state.game.animFrameId = requestAnimationFrame(drawLoop);
      };

      state.game.animFrameId = requestAnimationFrame(drawLoop);
    }


window.addEventListener('pagehide',stopCameraAndTimers);

// 카메라를 사용하는 창이 첫 프레임 처리까지 마친 뒤에만 수업 시작을 알린다.
let localStep='', studentStep='', frameDeadline=null;
const cameraMessages={
 permission:'카메라 사용을 허용해 주세요',
 loading:'사람 인식 프로그램을 다운로드하고 있어요',
 warming:'카메라 영상을 확인하고 있어요',
 denied:'카메라를 열 수 없어요',
 failed:'사람 인식 프로그램을 준비하지 못했어요',
 stalled:'카메라 영상이 들어오지 않아요'
};
function cameraOverlay(){
 return '<div id="mq-camera-progress" hidden role="status" aria-live="polite" aria-atomic="true"></div>';
}
function syncCameraOverlay(){
 const el=document.getElementById('mq-camera-progress');
 if(!el)return;
 const g=state.game,remote=state.route==='play'&&hasStudentWindow(),playing=state.route==='play';
 const step=remote?studentStep||'permission':localStep||'permission';
 const error=['failed','denied','stalled'].includes(step);
 const show=playing?(g.phase==='ready'||MnCams.waiting()):g.cameraActive&&!error;
 const key=show&&Object.hasOwn(cameraMessages,step)?step+(remote?'Remote':''):'';
 if(el.dataset.step===key)return;
 el.dataset.step=key;el.hidden=!key;
 if(!key){el.replaceChildren();return}
 const tip=step==='failed'?'인터넷 연결과 학교 네트워크의 다운로드 허용 여부를 확인해 주세요.':
  '카메라 연결과 권한을 확인하거나 교사 화면 위에서 다른 카메라를 선택하세요.';
 const retry=remote?'전자칠판용 창에서 다시 시도해 주세요.':
  '<button onclick="retryCamera()">다시 시도</button>'+
  (!g.survival?'<button class="manual" onclick="continueManually()">'+(g.phase==='ready'?'교사 판정으로 시작':'교사 판정으로 계속')+'</button>':'');
 el.innerHTML=`<div class="camera-card">
  ${error?'':'<span class="camera-ring" aria-hidden="true"></span>'}
  ${remote?'<div class="camera-remote">전자칠판용 창</div>':''}
  <div class="camera-title">${cameraMessages[step]}</div>
  <div class="camera-note">${error?tip:facePrivacy}</div>
  ${error?'<div class="camera-actions">'+retry+'</div>':''}
 </div>`;
}
function checkCameraStart(){
 const g=state.game;
 if(isStudentDisplayMode||state.route!=='play'||g.phase!=='ready')return;
 const token=g.voteToken;
 setTimeout(()=>{
   const step=hasStudentWindow()?studentStep:localStep;
   if(state.route==='play'&&g.phase==='ready'&&token===g.voteToken&&
      (step==='ok'||step==='manual'&&!g.survival))presentCurrentQuestion();
 },0);
}
function reportCamera(step){
 localStep=step;
 clearTimeout(frameDeadline);
 displayVotes();
 if(state.route!=='play')return;
 if(isStudentDisplayMode)window.opener?.postMessage({type:'mq-camera',token:state.game.voteToken,step},location.origin);
 else if(!hasStudentWindow())checkCameraStart();
}
function continueManually(){
 if(!state.game.survival&&['denied','failed','stalled'].includes(localStep)){
   stopGameCamera();cameraDenied=true;reportCamera('manual');
 }
}
function retryCamera(){
 if(state.route==='play'&&hasStudentWindow()||!['denied','failed','stalled'].includes(localStep))return;
 if(localStep==='failed'&&state.game.videoStream){useLocalDetector();return}
 if(state.route==='settings'){stopGameCamera();toggleSettingsPreviewCamera();return}
 stopGameCamera();cameraDenied=false;connectGameCamera(document.getElementById('game-video'));
}
