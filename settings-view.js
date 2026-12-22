    function renderSettingsScreen() {
      const g = state.game;
      const tab = state.settingsTab;

      const activeTheme = THEME_CONFIGS[g.theme] || THEME_CONFIGS.classic;

      return `
        <div class="page-shell settings-panel py-5 sm:py-8 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-xs font-bold text-amber-700">생존전은 교사가 확인한 결과만 반영합니다. 일반 퀴즈는 구역별 인원만 집계합니다.</p>
              <h2 class="text-2xl sm:text-3xl theme-display-title text-slate-900">수업 설정</h2>
              <p class="text-xs text-slate-500 mt-0.5">설정은 이 브라우저에 저장됩니다. 공용 기기에서는 수업 전 설정을 확인하세요.</p>
            </div>
            <button onclick="Object.assign(state.game, JSON.parse(JSON.stringify(DEFAULT_USER_PREFS))); saveUserGamePrefs(); render(); if(state.settingsTab==='camera') initSettingsCameraPreview(); showToast('기본 설정으로 초기화되었습니다.', 'info');" class="h-10 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-extrabold">
              처음 설정으로 되돌리기
            </button>
          </div>

          
          <div class="bg-white rounded-2xl p-1.5 border border-slate-200 shadow-sm settings-tabs gap-1.5">
            <button onclick="switchSettingsTab('theme')" class="h-11 px-3 rounded-xl text-xs sm:text-sm font-black transition flex items-center justify-center gap-1.5 ${tab === 'theme' ? 'bg-blue-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}">
              <span>🎨 디자인 테마</span>
              <span class="hidden sm:inline text-[.6875rem] opacity-85">(${activeTheme.name})</span>
            </button>
            <button onclick="switchSettingsTab('rules')" class="h-11 px-3 rounded-xl text-xs sm:text-sm font-black transition flex items-center justify-center gap-1.5 ${tab === 'rules' ? 'bg-blue-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}">
              <span>🏆 게임 진행·생존 규칙</span>
            </button>
            <button onclick="switchSettingsTab('camera')" class="h-11 px-3 rounded-xl text-xs sm:text-sm font-black transition flex items-center justify-center gap-1.5 ${tab === 'camera' ? 'bg-blue-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}">
              <span>📷 ${mqLabel.camera}</span>
            </button>
          </div>

          ${tab === 'theme' ? `
            
            <div class="rounded-3xl p-6 border shadow-sm space-y-5 ${activeTheme.panelClass}">
              <div>
                <h3 class="text-xl sm:text-2xl theme-display-title">화면 디자인 선택</h3>
                <p class="text-xs opacity-75 mt-0.5">테마를 선택하면 제목과 본문 글꼴, 색상, 배경이 바뀝니다.</p>
              </div>
              <div class="fluid-columns gap-4">
                ${Object.values(THEME_CONFIGS).map(th => {
                  const selected = g.theme === th.id;
                  return `
                    <button onclick="updateGamePref('theme', '${th.id}'); showToast('${th.name} 테마를 적용했습니다.', 'success');" class="p-5 rounded-2xl border-2 text-left transition flex flex-col justify-between gap-3 ${selected ? 'border-blue-600 bg-blue-500/15 ring-2 ring-blue-300 shadow-sm' : 'border-slate-300/60 bg-slate-500/5 hover:bg-slate-500/10'}">
                      <div class="flex items-center justify-between gap-2">
                        <span class="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[.6875rem] font-black">${th.badge}</span>
                        ${selected ? '<span class="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[.6875rem] font-black">✓ 현재 적용됨</span>' : ''}
                      </div>
                      <div>
                        <div>
                          <div class="theme-display-title theme-card-name" data-font-theme="${th.id}" style='--display-font:"${th.displayFont}"'>${th.name}</div>
                          <span class="theme-card-english text-xs font-semibold">(${th.en})</span>
                        </div>
                        <div class="text-xs font-semibold text-blue-600 mt-1">제목 · ${th.displayFont}<br>본문 · ${th.readingFont}</div>
                        <p class="text-xs theme-card-copy mt-1">${th.desc}</p>
                      </div>
                      <div class="flex gap-1.5 pt-1">
                        ${th.zonePalette.map(c => `<span class="h-4 flex-1 rounded-md border border-black/10" style="background:${c}"></span>`).join('')}
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : tab === 'rules' ? `
            
            <div class="space-y-5">
              <div class="fluid-columns gap-5">
                
                <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                  <div class="text-sm font-black text-amber-600">1. 생존 목표 인원 선택</div>
                  <p class="text-xs text-slate-500">생존전에서는 시작 인원이 목표보다 많을 때 목표 도달을 확인하고 종료합니다.</p>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    ${[
                      { val: 1, label: '최후의 1인', sub: '골든벨 방식' },
                      { val: 2, label: '최후의 2명', sub: 'TOP 2 결승' },
                      { val: 3, label: '최후의 3명', sub: 'TOP 3 시상' },
                      { val: 5, label: '최후의 5명', sub: 'TOP 5 선발' },
                      { val: 0, label: '전체 문항 완주', sub: '끝까지 진행' }
                    ].map(opt => {
                      const active = Number(g.targetSurvivors) === opt.val;
                      return `
                        <button onclick="updateGamePref('targetSurvivors', ${opt.val})" class="p-3 rounded-2xl border-2 text-left transition ${active ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm' : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'}">
                          <div class="text-xs font-black">${opt.label}</div>
                          <div class="text-[.625rem] mt-0.5 ${active ? 'text-slate-900 font-bold' : 'text-slate-500'}">${opt.sub}</div>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>

                
                <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                  <div class="text-sm font-black text-blue-600">2. 시간 및 진행 방식 설정</div>
                  <div class="space-y-1">
                    <div class="flex justify-between text-xs font-extrabold">
                      <span>문제 풀이 제한 시간</span>
                      <span class="text-blue-600" data-slider-value>${formatSliderValue('solveTimeSec', g.solveTimeSec)}</span>
                    </div>
                    <input type="range" min="5" max="60" step="1" value="${g.solveTimeSec}" data-setting="solveTimeSec" aria-label="문제 풀이 제한 시간" oninput="updateSettingsSlider(this)" class="w-full" />
                  </div>
                  <div class="space-y-1 pt-2 border-t border-slate-100">
                    <div class="flex justify-between text-xs font-extrabold">
                      <span>카운트다운 효과음 시작 시점</span>
                      <span class="text-blue-600" data-slider-value>${formatSliderValue('countdownSoundStartSec', g.countdownSoundStartSec)}</span>
                    </div>
                    <input type="range" min="0" max="15" step="1" value="${g.countdownSoundStartSec}" data-setting="countdownSoundStartSec" aria-label="카운트다운 효과음 시작 시점" oninput="updateSettingsSlider(this)" class="w-full" />
                  </div>
                  <div class="space-y-1 pt-2 border-t border-slate-100">
                    <div class="flex justify-between text-xs font-extrabold">
                      <span>정답 확인 및 탈락자 이동 시간</span>
                      <span class="text-blue-600" data-slider-value>${formatSliderValue('revealMoveTimeSec', g.revealMoveTimeSec)}</span>
                    </div>
                    <input type="range" min="3" max="30" step="1" value="${g.revealMoveTimeSec}" data-setting="revealMoveTimeSec" aria-label="정답 확인 및 탈락자 이동 시간" oninput="updateSettingsSlider(this)" class="w-full" />
                  </div>
                  <div class="setting-row flex items-center justify-between pt-2 border-t border-slate-100">
                    <span class="text-xs font-black text-slate-800">다음 문제 넘김</span>
                    <div class="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                      <button onclick="updateGamePref('autoAdvance', false)" class="h-8 px-3 rounded-lg text-xs font-extrabold ${!g.autoAdvance ? 'bg-slate-900 text-white' : 'text-slate-600'}">수동 넘김</button>
                      <button onclick="updateGamePref('autoAdvance', true)" class="h-8 px-3 rounded-lg text-xs font-extrabold ${g.autoAdvance ? 'bg-blue-600 text-white' : 'text-slate-600'}">자동 넘김</button>
                    </div>
                  </div>
                  <div class="setting-row flex items-center justify-between pt-2 border-t border-slate-100">
                    <span class="text-xs font-black text-slate-800">패자부활전 문항 실행</span>
                    <button onclick="updateGamePref('enableRevival', !state.game.enableRevival)" class="h-8 px-3.5 rounded-xl text-xs font-extrabold ${g.enableRevival ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'}">
                      ${g.enableRevival ? '사용함' : '건너뛰기'}
                    </button>
                  </div>
                </div>
              </div>

              
              <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div>
                  <div class="text-sm font-black text-rose-600">3. 전원 탈락 시 처리 규칙 및 수업 화면 안내 문구 편집</div>
                  <p class="text-xs text-slate-500 mt-0.5">목표 인원 도달 전 모든 학생이 오답을 선택했을 때 적용할 규칙과 수업 화면에 크게 띄울 문구를 직접 수정하세요.</p>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                  ${[
                    { id: 'revive_all', num: '①', title: '전원 부활', desc: '탈락한 전원에게 한 번 더 기회를 주어 다시 참여시킵니다.', msgKey: 'allEliminatedMsgRevive' },
                    { id: 'void_round', num: '②', title: '탈락 무효', desc: '이번 문제 결과를 무효로 하고 직전 생존 인원 그대로 진행합니다.', msgKey: 'allEliminatedMsgVoid' },
                    { id: 'end_game', num: '③', title: '즉시 게임 종료', desc: '전원 탈락 안내를 띄우고 현재 라운드에서 퀴즈를 종료합니다.', msgKey: 'allEliminatedMsgEnd' }
                  ].map(rule => {
                    const active = g.allEliminatedRule === rule.id;
                    return `
                      <div onclick="updateGamePref('allEliminatedRule', '${rule.id}')" class="cursor-pointer p-4 rounded-2xl border-2 transition space-y-2.5 ${active ? 'border-rose-600 bg-rose-50/50 shadow-sm' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}">
                        <div class="flex items-center justify-between">
                          <span class="text-xs font-black ${active ? 'text-rose-700' : 'text-slate-900'}">${rule.num} ${rule.title}</span>
                          ${active ? '<span class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[.625rem] font-black">선택됨</span>' : ''}
                        </div>
                        <p class="text-[.6875rem] text-slate-600 leading-relaxed">${rule.desc}</p>
                        <div onclick="event.stopPropagation()">
                          <label class="text-[.625rem] font-extrabold text-slate-500 block mb-1">수업 화면 대형 안내 문구</label>
                          <textarea rows="2" oninput="updateGamePref('${rule.msgKey}', this.value, false)" class="w-full p-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500">${escapeHtml(g[rule.msgKey])}</textarea>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
          ` : `
            
            <div class="camera-layout gap-5">
              
              <div class="min-w-0 rounded-3xl p-3.5 sm:p-5 border shadow-sm space-y-3 ${activeTheme.panelClass}">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div class="text-sm font-black">실시간 카메라 · 구역 인식 미리보기</div>
                    <p class="text-[.6875rem] opacity-75">카메라를 켜고 학생의 위치와 실제 인원수가 맞는지 확인하세요.</p>
                  </div>
                  <div class="camera-toolbar">
                    <button onclick="state.settingsPreviewMode='OX'; render(); initSettingsCameraPreview();" class="h-8 px-3 rounded-xl text-xs font-extrabold border ${state.settingsPreviewMode === 'OX' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-100 text-slate-700 border-slate-200'}">OX 구역</button>
                    <button onclick="state.settingsPreviewMode='4CHOICE'; render(); initSettingsCameraPreview();" class="h-8 px-3 rounded-xl text-xs font-extrabold border ${state.settingsPreviewMode === '4CHOICE' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-100 text-slate-700 border-slate-200'}">4지선다 구역</button>
                    <button onclick="toggleSettingsPreviewCamera()" class="h-8 px-3 rounded-xl text-xs font-extrabold ${g.cameraActive ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}">
                      ${g.cameraActive ? '카메라 끄기' : '📷 카메라 켜기'}
                    </button>
                  </div>
                </div>

                ${MnCams.ui('preview')}
                ${g.cameraActive?`<span id="mq-count" class="rounded-lg bg-slate-900 px-2 py-1 text-sm font-bold text-white" role="status">${escapeHtml(voteText())}</span>
              <button id="mq-load" hidden onclick="retryCamera()" class="rounded-lg bg-blue-700 px-3 py-2 text-sm text-white font-bold">카메라 준비 다시 시도</button>`:''}
                ${g.cameraActive?`<div id="mq-distance" hidden><label><input type="checkbox" ${distanceAssist?'checked':''} onchange="setDistanceAssist(this.checked)"> 거리·그늘 보정</label> <small id="mq-distance-note"></small></div><div class="mq-key">파랑은 선택, 주황은 경계, 빨강은 구역 밖입니다. 회색 ‘재확인’은 인원에서 제외됩니다.</div>`:''}
                ${g.cameraActive?bodyPanel():''}
                <div id="settings-preview-box"  class="camera-preview relative w-full rounded-2xl overflow-hidden border-2 border-slate-300 bg-slate-900 select-none">
                  <video id="settings-preview-video" playsinline muted class="hidden"></video>
                  <canvas id="settings-preview-canvas" class="w-full h-full block cursor-grab active:cursor-grabbing"></canvas>
            ${cameraOverlay()}

                  
                  <div
                    id="settings-hud-preview"
                    style="${(g.hudX !== null && g.hudY !== null) ? `left:min(${g.hudX}px, max(8px, calc(100% - 14.6875rem - 8px))); top:min(${g.hudY}px, max(8px, calc(100% - 7.25rem)));` : 'right:12px; bottom:12px;'} opacity:${g.hudOpacity};"
                    class="camera-preview-hud absolute z-20 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-white/25 text-white shadow-xl p-2.5 space-y-2"
                  >
                    <div id="settings-hud-drag-handle" class="cursor-move flex items-center justify-between gap-1 pb-1.5 border-b border-white/15">
                      <span class="text-[.625rem] font-black text-amber-300">⠿ 교사 조작 리모컨 (드래그)</span>
                      <span id="settings-hud-opacity-text" class="text-[.625rem] font-bold text-slate-300">${Math.round(g.hudOpacity * 100)}%</span>
                    </div>
                    <div class="grid grid-cols-2 gap-1 text-[.625rem] font-extrabold">
                      <div class="h-7 rounded-lg bg-blue-600 flex items-center justify-center">▶ 문제 제시</div>
                      <div class="h-7 rounded-lg bg-slate-800 flex items-center justify-center">⏸ 일시정지</div>
                      <div class="h-7 rounded-lg bg-emerald-600 flex items-center justify-center">✓ 정답 공개</div>
                      <div class="h-7 rounded-lg bg-indigo-600 flex items-center justify-center">다음 문제 →</div>
                    </div>
                  </div>

                  <div class="absolute bottom-2.5 left-2.5 right-[min(15.5rem,48%)] camera-preview-toolbar flex items-center justify-between pointer-events-none">
                    <span class="px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-[.625rem] font-bold">
                      ${g.cameraActive ? '머리 위 표시가 답을 고른 구역과 맞는지 확인하세요.' : '카메라를 켜고 구역 확인'}
                    </span>
                    <span class="px-2.5 py-1 rounded-lg bg-slate-950/75 text-amber-300 text-[.625rem] font-bold camera-preview-label">
                      ${g.cameraActive ? '● 웹캠 LIVE' : '카메라 꺼짐'}
                    </span>
                  </div>
                </div>
              </div>

              
              <div class="min-w-0 rounded-3xl p-3.5 sm:p-5 border shadow-sm space-y-4 ${activeTheme.panelClass}">
                <div class="text-sm font-black text-emerald-600">구역 배치 및 경계선 세부 조정</div>

                <div class="space-y-1.5">
                  <div class="text-xs font-black">4지선다 구역 분할 방식</div>
                  <div class="grid grid-cols-2 gap-2">
                    <button onclick="updateGamePref('choice4Layout', 'horizontal', false); state.settingsPreviewMode='4CHOICE'; render(); initSettingsCameraPreview();" class="p-2.5 rounded-xl border-2 text-left transition ${g.choice4Layout === 'horizontal' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-800 border-slate-200'}">
                      <div class="text-xs font-black">가로 4구역 (1×4)</div>
                      <div class="text-[.625rem] opacity-85">좌에서 우로 1·2·3·4번</div>
                    </button>
                    <button onclick="updateGamePref('choice4Layout', 'grid2x2', false); state.settingsPreviewMode='4CHOICE'; render(); initSettingsCameraPreview();" class="p-2.5 rounded-xl border-2 text-left transition ${g.choice4Layout === 'grid2x2' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-800 border-slate-200'}">
                      <div class="text-xs font-black">사분면 배치 (2×2)</div>
                      <div class="text-[.625rem] opacity-85">상하좌우 4칸 구역</div>
                    </button>
                  </div>
                </div>

                <div class="space-y-1 pt-2 border-t border-slate-200/70">
                  <div class="flex justify-between text-xs font-extrabold">
                    <span>정답 구역 경계선 두께 (실시간 반영)</span>
                    <span class="text-blue-600" data-slider-value>${formatSliderValue('boundaryWidthRatio', g.boundaryWidthRatio)}</span>
                  </div>
                  <input type="range" min="0.015" max="0.08" step="0.005" value="${g.boundaryWidthRatio}" data-setting="boundaryWidthRatio" aria-label="정답 구역 경계선 두께" oninput="updateSettingsSlider(this)" class="w-full" />
                  <div class="text-[.6875rem] opacity-75">현재 경계선 폭: <strong data-slider-value>${formatSliderValue('boundaryWidthRatio', g.boundaryWidthRatio)}</strong></div>
                </div>

                <div class="space-y-1 pt-2 border-t border-slate-200/70">
                  <div class="flex justify-between text-xs font-extrabold">
                    <span>머리와 태그 사이 간격</span>
                    <span class="text-blue-600" data-slider-value>${formatSliderValue('headBadgeGapPx', g.headBadgeGapPx)}</span>
                  </div>
                  <input type="range" min="0" max="66" step="2" value="${g.headBadgeGapPx}" data-setting="headBadgeGapPx" aria-label="머리와 태그 사이 간격" oninput="updateSettingsSlider(this)" class="w-full" />
                </div>

                <div class="setting-row flex items-center justify-between pt-2 border-t border-slate-200/70">
                  <span class="text-xs font-black">카메라 좌우 반전 (거울 모드)</span>
                  <button onclick="updateGamePref('mirrorCamera', !state.game.mirrorCamera, false); render(); initSettingsCameraPreview();" class="h-8 px-3.5 rounded-xl text-xs font-extrabold ${g.mirrorCamera ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}">
                    ${g.mirrorCamera ? '켜짐' : '꺼짐'}
                  </button>
                </div>

                <div class="setting-row flex items-center justify-between pt-2 border-t border-slate-200/70">
                  <span class="text-xs font-black">카운트·정답 효과음</span>
                  <button onclick="updateGamePref('soundEnabled', !state.game.soundEnabled)" class="h-8 px-3.5 rounded-xl text-xs font-extrabold ${g.soundEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}">
                    ${g.soundEnabled ? '켜짐' : '음소거'}
                  </button>
                </div>

                <div class="space-y-1 pt-2 border-t border-slate-200/70">
                  <div class="flex justify-between text-xs font-extrabold">
                    <span>수업 진행 버튼의 투명도</span>
                    <span id="settings-hud-opacity-val" class="text-blue-600">${Math.round(g.hudOpacity * 100)}%</span>
                  </div>
                  <input type="range" min="0.25" max="1" step="0.05" value="${g.hudOpacity}" oninput="const v=Number(this.value); updateGamePref('hudOpacity', v, false); document.getElementById('settings-hud-opacity-val').textContent=Math.round(v*100)+'%'; const t=document.getElementById('settings-hud-opacity-text'); if(t) t.textContent=Math.round(v*100)+'%'; const h=document.getElementById('settings-hud-preview'); if(h) h.style.opacity=v;" class="w-full" />
                </div>
              </div>
            </div>
          `}
        </div>
      `;
    }
