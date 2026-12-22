    function renderPlayScreen() {
      const quiz = state.quizzes.find(q => q.id === state.selectedQuizId) || state.quizzes[0];
      const questions = getActivePlayableQuestions(quiz);
      const g = state.game;
      const q = questions[g.questionIndex] || questions[0];
      if (!q) return '<p class="p-6">진행할 문항이 없습니다.</p>';
      const phase = g.phase;
      const isRevealed = phase === 'revealed' || phase === 'finished';
      const isSpecial = ['revival_intro', 'all_eliminated_alert', 'finished'].includes(phase);
      const four=q.options.length===4;
      const isTeacherMonitor = hasStudentWindow();
      const theme = THEME_CONFIGS[g.theme] || THEME_CONFIGS.classic;
      const hudStyle = (g.hudX !== null && g.hudY !== null)
        ? `left: min(${g.hudX}px, max(0px, calc(100% - 188px))); top: min(${g.hudY}px, calc(100% - 120px)); opacity: ${g.hudOpacity};`
        : `right: 8px; bottom: 8px; opacity: ${g.hudOpacity};`;

      return `
        <div class="page-shell play-layout py-2 gap-2">
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 border ${theme.cardClass}">
            <div class="flex flex-wrap items-center gap-2 text-xs font-black">
              <span class="rounded-lg bg-blue-600 px-2 py-1 text-white">${q.stage === 'revival' ? '패자부활전 · ' : ''}문제 ${g.questionIndex + 1} / ${questions.length}</span>
              <span id="game-timer-badge" class="rounded-lg bg-slate-900 px-2 py-1 text-white">${gameTimerText()}</span>
              <span class="rounded-lg bg-emerald-100 px-2 py-1 text-emerald-900">${g.survival?'생존전 · 교사 판정 확인':'일반 퀴즈'}</span>
              <span id="mq-count" class="rounded-lg bg-slate-900 px-2 py-1 text-sm font-bold text-white" role="status">${escapeHtml(voteText())}</span>
              <button id="mq-load" hidden onclick="retryCamera()" class="rounded-lg bg-blue-700 px-3 py-2 text-sm text-white font-bold">카메라 준비 다시 시도</button>
            </div>
            ${!isStudentDisplayMode ? `
              <div class="cam-actions flex flex-wrap gap-2 text-xs font-extrabold">
                ${phase==='finished'?'':MnCams.ui('live')+MnCams.mirrorButton()}
                <button onclick="openStudentWindow()" class="rounded-lg bg-emerald-700 px-3 py-1.5 text-white">${isTeacherMonitor ? '전자칠판용 창으로 이동' : mqLabel.student}</button>
                <button onclick="navigate('home')" class="rounded-lg bg-slate-200 px-3 py-1.5 text-slate-900">퀴즈 종료</button>
              </div>
            ` : phase==='finished'?'':MnCams.mirrorButton()}
          </div>


          ${survivalBar(g)}
          ${isTeacherMonitor ? `
            <section class="teacher-answer relative rounded-3xl border border-emerald-200 bg-slate-950 px-6 py-12 text-white">
              ${cameraOverlay()}
              <p class="text-base font-extrabold text-emerald-300">교사용 정답</p>
              <strong class="mt-4 block text-emerald-200">${q.type === 'OX' ? '' : `${q.answerIndex + 1}번 · `}${escapeHtml(q.options[q.answerIndex])}</strong>
              <h2 class="mt-6 text-xl sm:text-2xl theme-display-title">${escapeHtml(q.question)}</h2>
              ${q.explanation ? `<p class="mt-4 text-base text-slate-200">${escapeHtml(q.explanation)}</p>` : ''}
            </section>
          ` : `
          ${!isSpecial&&phase!=='ready'?`
            <div class="stage-question-band">
              <h2 id="stage-question">${escapeHtml(q.question)}</h2>
              <div id="stage-countdown" class="stage-countdown" aria-hidden="true" hidden></div>
            </div>`:''}
          <div id="play-stage-box" class="quiz-stage ${four?'four-zones':''} ${isStudentDisplayMode ? 'student-stage' : ''} relative w-full rounded-2xl overflow-hidden bg-slate-900 select-none">
            <video id="game-video" playsinline muted class="hidden"></video>
            <canvas id="game-canvas" class="w-full h-full block cursor-grab active:cursor-grabbing"></canvas>
            ${cameraOverlay()}

            ${four&&!isSpecial&&phase!=='ready'?boardOptions(q,g,isRevealed):''}
            ${phase==='answering'?'<div class="move-cue">이동 시작!</div>':''}
            ${isSpecial ? `
              <div class="absolute inset-0 pointer-events-none flex flex-col items-center justify-center px-6 text-center z-20">
                <div class="text-4xl sm:text-7xl theme-display-title text-amber-300 drop-shadow-lg">${escapeHtml(g.specialBannerText)}</div>
                <div class="mt-3 text-base sm:text-2xl font-black text-white drop-shadow-lg">${escapeHtml(g.specialBannerSub)}</div>
              </div>
            ` : ''}
            <div
              id="teacher-control-hud" ${g.survival&&['hold','revealed','finished'].includes(phase)?'hidden':''}
              style="${hudStyle}"
              class="${g.showLiveSettings?'expanded':''} absolute z-30 w-[184px] max-w-[95%] rounded-2xl bg-slate-950/90 backdrop-blur-md border border-white/20 text-white shadow-2xl p-1.5 space-y-1"
            >
              <div id="teacher-hud-drag-handle" class="cursor-move flex items-center justify-between gap-1 pb-1 border-b border-white/15">
                <span class="text-[.6875rem] font-black text-amber-300 flex items-center gap-1">
                  ⠿ 조작 리모컨
                </span>
                <div class="flex items-center gap-1.5" onpointerdown="event.stopPropagation()">
                  
                  <input
                    type="range" aria-label="진행 버튼 투명도" title="진행 버튼 투명도"
                    min="0.25"
                    max="1"
                    step="0.05"
                    value="${g.hudOpacity}"
                    oninput="const v=Number(this.value); state.game.hudOpacity=v; document.getElementById('teacher-control-hud').style.opacity=v; if(isStudentDisplayMode) state.game.adjustedLocalHud=true; else saveUserGamePrefs();"
                    class="w-10 accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-1.5">
                <button onclick="runGameControl('present')" class="h-7 px-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[.6875rem] font-extrabold flex items-center justify-center whitespace-nowrap">
                  ▶ ${mqLabel.present}
                </button>
                <button onclick="runGameControl('pause')" class="h-7 px-1 rounded-lg ${g.paused ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-white'} text-[.6875rem] font-extrabold flex items-center justify-center whitespace-nowrap">
                  ${g.paused ? '▶ 재개' : '⏸ 일시정지'}
                </button>
                <button onclick="runGameControl('reveal')" class="h-7 px-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[.6875rem] font-extrabold flex items-center justify-center whitespace-nowrap">
                  ✓ ${mqLabel.reveal}
                </button>
                <button ${g.survival?'disabled title="결과 확인 후 진행합니다" style="opacity:.4"':''} onclick="runGameControl('next')"  class="h-7 px-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[.6875rem] font-extrabold flex items-center justify-center whitespace-nowrap">
                  ${mqLabel.next} →
                </button>
              </div>

              <button onclick="state.game.showLiveSettings=!state.game.showLiveSettings; render(); initCameraAndGameLoop();" class="w-full h-6 rounded-lg bg-white/10 hover:bg-white/15 text-[.6875rem] font-extrabold text-slate-200 flex items-center justify-center">
                ⚙ 진행 설정 ${g.showLiveSettings ? '▲' : '▼'}
              </button>

              ${g.showLiveSettings ? `
                <div class="p-2.5 rounded-xl bg-black/50 border border-white/10 space-y-2 text-[.6875rem]">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-slate-300 font-bold">풀이 시간</span>
                    <div class="flex items-center gap-1">
                      <input type="number" min="5" max="90" value="${g.solveTimeSec}" onchange="updateGamePref('solveTimeSec', Math.max(5, Number(this.value)), false)" class="w-14 px-2 py-1 rounded bg-slate-800 border border-slate-600 text-white font-black text-center" />
                      <span>초</span>
                    </div>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-slate-300 font-bold">카운트 소리 시작</span>
                    <div class="flex items-center gap-1">
                      <input type="number" min="0" max="20" value="${g.countdownSoundStartSec}" onchange="updateGamePref('countdownSoundStartSec', Math.max(0, Number(this.value)), false)" class="w-14 px-2 py-1 rounded bg-slate-800 border border-slate-600 text-white font-black text-center" />
                      <span>초 전</span>
                    </div>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-slate-300 font-bold">정답·이동 시간</span>
                    <div class="flex items-center gap-1">
                      <input type="number" min="2" max="60" value="${g.revealMoveTimeSec}" onchange="updateGamePref('revealMoveTimeSec', Math.max(2, Number(this.value)), false)" class="w-14 px-2 py-1 rounded bg-slate-800 border border-slate-600 text-white font-black text-center" />
                      <span>초</span>
                    </div>
                  </div>
                  <div class="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                    <span class="text-slate-300 font-bold">문제 넘김</span>
                    <button ${g.survival?'disabled':''} onclick="updateGamePref('autoAdvance', !state.game.autoAdvance, true);" class="px-2.5 py-1 rounded-lg font-extrabold ${g.autoAdvance ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-200'}">
                      ${g.survival?'교사 확인':g.autoAdvance ? '자동 넘김' : '수동 넘김'}
                    </button>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
          ${isRevealed&&q.explanation?`<div class="answer-note">${escapeHtml(q.explanation)}</div>`:''}
          `}
        </div>
      `;
    }

// 보기 좌표는 캔버스의 판정 구역과 같은 여백, 같은 행·열 순서를 사용한다.
function boardOptions(q,g,revealed){
  const grid=g.choice4Layout==='grid2x2';
  return `<ol id="zone-answers" aria-label="선택 구역" class="${grid?'two-rows':''}" style="inset:${100*g.activeMarginRatio}%">
    ${q.options.map((text,i)=>`<li data-zone="${i}" class="${revealed&&i===q.answerIndex?'is-correct':''}"><span>${escapeHtml(text)}</span></li>`).join('')}
  </ol>`;
}
let boardObserver=null;
function fitBoardText(){
  const box=document.getElementById('play-stage-box');
  if(!box)return;
  // 글꼴과 실제 줄바꿈을 측정한다. 넘치는 글자를 숨기지 않는다.
  function fit(node,width,height,limit){
    if(width<=0||height<=0)return;
    let min=1,max=Math.floor(limit);
    while(min<max){
      const size=Math.ceil((min+max)/2);
      node.style.fontSize=size+'px';
      if(node.scrollHeight<=height&&node.scrollWidth<=width)min=size;
      else max=size-1;
    }
    node.style.fontSize=min+'px';
    return min;
  }
  const title=document.getElementById('stage-question');
  if(title){
    const h=window.innerHeight;
    fit(title,title.clientWidth,Math.max(76,Math.floor(.22*h)),Math.max(24,Math.min(box.clientWidth*.034,h*.055)));
  }
  const note=document.querySelector('.answer-note');
  if(note)fit(note,note.clientWidth,Math.max(52,Math.floor(innerHeight*.14)),Math.max(15,Math.min(26,innerWidth*.014)));
  const list=document.getElementById('zone-answers');
  if(!list)return;
  const canvas=document.getElementById('game-canvas');
  if(canvas)canvas.zoneTexts=Array.from(list.children,c=>{
    const chars=Array.from(c.textContent.trim().replace(/\s+/g,' '));
    return chars.length>12?chars.slice(0,9).join('')+'…':chars.join('');
  });
  const hud=document.getElementById('teacher-control-hud');
  const blocker=hud&&!hud.hidden?hud.getBoundingClientRect():null;
  const gap=Math.ceil(box.clientWidth*state.game.boundaryWidthRatio/2)+6;
  const line=Math.ceil(box.clientHeight*state.game.boundaryWidthRatio/2)+5;
  const cells=Array.from(list.children).map(cell=>{
    const b=cell.getBoundingClientRect(),text=cell.firstElementChild;
    let top=line,bottom=b.height-line;
    const left=Math.min(gap,b.width*.19);
    // 원래 중심에 놓되, 조작 리모컨이 보기와 겹치면 남은 공간에 놓는다.
    if(blocker&&blocker.right>b.left+left&&blocker.left<b.right-left&&blocker.top<b.bottom&&blocker.bottom>b.top){
      const above=blocker.top-b.top-6,below=blocker.bottom-b.top+6;
      if(above-top>=bottom-below&&above>top+20)bottom=Math.min(bottom,above);
      else if(bottom>below+20)top=Math.max(top,below);
    }
    const width=Math.max(1,Math.floor(b.width-2*left)),height=Math.max(1,Math.floor(bottom-top));
    text.style.maxWidth=width+'px';
    const size=fit(text,width,height,Math.min(b.width*.34,b.height*.44,box.clientHeight*.21,box.clientWidth*.078));
    return {text,size,top,bottom,center:b.height/2};
  });
  const shared=Math.min(...cells.map(c=>c.size));
  for(const c of cells)c.text.style.fontSize=shared+'px';
  for(const c of cells){
    const r=c.text.offsetHeight/2;
    c.text.style.top=Math.round(Math.min(c.bottom-r,Math.max(c.top+r,c.center)))+'px';
  }
  // 캔버스 좌표로 한 번만 변환한다. 인식 위치와 판정에는 영향을 주지 않는다.
  if(canvas){
    const base=canvas.getBoundingClientRect();
    canvas.answerRects=cells.map(({text})=>{
      const b=text.getBoundingClientRect();
      return {left:b.left-base.left-4,top:b.top-base.top-4,right:b.right-base.left+4,bottom:b.bottom-base.top+4};
    });
  }
}
function watchBoard(){
  boardObserver?.disconnect();boardObserver=null;
  const box=document.getElementById('play-stage-box');
  if(!box)return;
  fitBoardText();
  if(typeof ResizeObserver==='function'){
    boardObserver=new ResizeObserver(()=>{if(box.isConnected)fitBoardText()});
    boardObserver.observe(box);
    const hud=document.getElementById('teacher-control-hud');
    if(hud)boardObserver.observe(hud);
  }
}
window.addEventListener('resize',fitBoardText);
document.fonts?.addEventListener?.('loadingdone',fitBoardText);

