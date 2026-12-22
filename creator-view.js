 function renderInsertQuestionBar(insertIndex) {
   return `
     <div class="flex flex-wrap items-center justify-center gap-2 py-1.5 px-3 rounded-xl border border-dashed border-slate-300 bg-white/80 hover:border-blue-400 transition">
       <span class="text-[.6875rem] font-bold text-slate-400 mr-1">${insertIndex === 0 ? '맨 앞에 추가:' : `${insertIndex}번 다음 위치에 바로 추가:`}</span>
       <button onclick="insertDraftQuestionAt(${insertIndex}, 'OX', 'main')" class="h-7 px-2.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-[.6875rem] font-extrabold transition">+ 본 문제(OX)</button>
       <button onclick="insertDraftQuestionAt(${insertIndex}, '4CHOICE', 'main')" class="h-7 px-2.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 text-[.6875rem] font-extrabold transition">+ 본 문제(4지선다)</button>
       <button onclick="insertDraftQuestionAt(${insertIndex}, 'OX', 'revival')" class="h-7 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[.6875rem] font-extrabold transition">+ 🔥 패자부활전(OX)</button>
       <button onclick="insertDraftQuestionAt(${insertIndex}, '4CHOICE', 'revival')" class="h-7 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[.6875rem] font-extrabold transition">+ 🔥 패자부활전(4지선다)</button>
     </div>
   `;
 }

 function renderCreatorScreen() {
   if(mqReview)return renderImportPanel();
   if(mnAssist)return mnView();
   const c=state.creator,k=maker.page;
   if(k==='menu')return mkMenu(c);
   const box=body=>`<div class="page-shell mk-work space-y-4">${mkHeader()}${body}</div>`;
   if(k==='bank')return box(mkBank());
   if(k==='manual'&&maker.collect)return box(mkWrite());
   if(k==='mix')return box(mkMix());
   if(k==='files')return box(mqOpenPanel()+`<div class="mk-box">           <div class="fluid-columns gap-4 pt-2 border-t border-slate-100">
             <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-3">
               <div class="space-y-1">
                 <div class="text-xs font-black text-slate-900">엑셀 표준 양식 받기</div>
                 <p class="text-[.6875rem] text-slate-600">표준 엑셀 양식(.xlsx)에 문제유형(OX / 4지선다), 질문, 보기, 정답번호를 입력해 준비하세요.</p>
               </div>
               <button onclick="downloadExcelTemplate()" class="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-extrabold self-start flex items-center justify-center whitespace-nowrap">
                 ⬇ 엑셀 표준 양식 받기 (.xlsx)
               </button>
             </div>
             <div class="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between gap-3">
               <div class="space-y-1">
                 <div class="text-xs font-black text-emerald-950">엑셀을 점검하거나 기존 문항에 추가하기</div>
                 <p class="text-[.6875rem] text-emerald-800">문항을 점검하고 수정한 뒤 선택한 문항만 편집기에 반영하세요. XLSX · XLS · CSV</p>
               </div>
               <label class="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm self-start inline-flex items-center justify-center cursor-pointer whitespace-nowrap">
                 ⬆ ${mqLabel.sheet}
                 <input type="file" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleExcelUpload(event)" />
               </label>
             </div>
           </div>
         </div>
`);
   if(k==='practice')return box(`         
         <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
           
           <div class="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-4">
             <div class="flex flex-wrap items-center justify-between gap-2">
               <span class="text-xs font-black text-blue-950">유형과 문항 수 선택</span>
             </div>
             <div class="fluid-columns gap-4">
               <div class="space-y-1.5">
                 <label class="text-xs font-black text-slate-800 block">문제 유형 (중복 선택 가능 · 필수)</label>
                 <div class="flex gap-2">
                   ${[
                     { id: 'OX', label: 'OX 퀴즈' },
                     { id: '4CHOICE', label: '4지선다' }
                   ].map(fmt => {
                     const active = c.selectedFormats.includes(fmt.id);
                     return `<button onclick="toggleCreatorFormat('${fmt.id}')" class="flex-1 py-2.5 rounded-xl text-xs font-extrabold border transition ${active ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}">${active ? '✓ ' : ''}${fmt.label}</button>`;
                   }).join('')}
                 </div>
               </div>
               <div class="space-y-1.5">
                 <label class="text-xs font-black text-slate-800 block">문항 수</label>
                 <div class="flex flex-wrap gap-1.5">
                   ${[5, 10, 20].map(num => `
                     <button onclick="state.creator.isCustomQuestionCount=false; state.creator.questionCount=${num}; render();" class="flex-1 min-w-[60px] py-2.5 rounded-xl text-xs font-extrabold border transition ${!c.isCustomQuestionCount && c.questionCount === num ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}">${num}문항</button>
                   `).join('')}
                   <button onclick="state.creator.isCustomQuestionCount=true; render(); setTimeout(()=>document.getElementById('custom-q-count-input')?.focus(), 40);" class="flex-1 min-w-[68px] py-2.5 rounded-xl text-xs font-extrabold border transition ${c.isCustomQuestionCount ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}">직접 입력</button>
                 </div>
                 ${c.isCustomQuestionCount ? `
                   <div class="flex items-center gap-2 pt-1.5">
                     <input
                       id="custom-q-count-input"
                       type="text"
                       inputmode="numeric"
                       pattern="[0-9]*"
                       value="${escapeHtml(c.questionCount || '')}"
                       placeholder="희망 문항 수"
                       oninput="const onlyNum = this.value.replace(/[^0-9]/g, ''); this.value = onlyNum; state.creator.questionCount = onlyNum ? Number(onlyNum) : '';"
                       class="w-36 px-3 py-2 rounded-xl border border-blue-400 bg-white text-xs font-black text-slate-900 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-blue-500"
                     />
                     <span class="text-[.6875rem] font-bold text-slate-600">문항 (숫자만 입력해 주세요)</span>
                   </div>
                 ` : ''}
               </div>
             </div>
           </div>

             <div class="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-3">
               <div class="text-xs font-black text-purple-900">글을 붙여넣거나 텍스트 파일(.txt)을 선택하세요. · 보기와 정답은 직접 작성하세요.</div>
               <div class="flex flex-wrap items-center gap-3">
                 <label class="cursor-pointer px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-sm">
                   📎 자료 파일 첨부하기
                   <input type="file" accept=".txt,text/plain" class="hidden" onchange="handleMaterialFileSelect(event)" />
                 </label>
                 <span class="text-xs font-bold text-slate-700">${c.materialFileName ? `첨부됨: ${escapeHtml(c.materialFileName)}` : '선택된 파일 없음'}</span>
               </div>
               <textarea rows="4" oninput="state.creator.materialText=this.value" placeholder="또는 출제할 지문/핵심 내용을 여기에 직접 붙여넣으셔도 됩니다." class="w-full p-3.5 rounded-xl border border-purple-200 bg-white text-xs font-medium">${escapeHtml(c.materialText)}</textarea>
               <button onclick="makeTextDraft()" class="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-black text-sm shadow-md transition">
                 지문을 편집 초안으로 가져오기
               </button>
             </div>

         </div>
`);
   return `<div class="page-shell mk-work space-y-4">${mkHeader()}
       ${k==='manual'||!c.draftQuestions.length?`         <!-- 상위 1: 직접 작성 · 엑셀 점검 -->
         <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
           <div class="flex flex-wrap items-center justify-between gap-3">
             <div>
               <h3 class="text-base font-black text-slate-900">직접 작성</h3>
               <p class="text-xs text-slate-500">추가한 문항에 질문과 정답을 적어 주세요.</p>
             </div>
             <div class="layout-actions">
               <button onclick="addEmptyDraftQuestion('OX', 'main')" class="h-10 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center whitespace-nowrap">+ 본 문제(OX)</button>
               <button onclick="addEmptyDraftQuestion('4CHOICE', 'main')" class="h-10 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center justify-center whitespace-nowrap">+ 본 문제(4지선다)</button>
               <button onclick="addEmptyDraftQuestion('OX', 'revival')" class="h-10 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center justify-center whitespace-nowrap">+ 🔥 패자부활전 문항</button>
             </div>
           </div>

</div>`:''}
       <!-- 생성/업로드된 문제 웹 즉시 확인 및 수정 영역 -->
       ${c.draftQuestions.length > 0 ? `
         <div id="draft-questions-section" oninput="mqChanged()" class="bg-white rounded-3xl p-6 border-2 border-blue-200 shadow-sm space-y-5">
           <div class="space-y-3 pb-4 border-b border-slate-200">
             <div class="flex flex-wrap items-center justify-between gap-2">
               <label class="text-xs font-black text-slate-700" for="draft-title">퀴즈 제목</label>
               <span class="text-[.6875rem] font-bold text-slate-500">총 ${c.draftQuestions.length}문항 (본 문제 ${c.draftQuestions.filter(x => x.stage !== 'revival').length} · 패자부활전 ${c.draftQuestions.filter(x => x.stage === 'revival').length})</span>
             </div>
             <div class="edit-fields">
               <input id="draft-title" aria-label="퀴즈 제목" placeholder="제목을 입력하세요" value="${escapeHtml(c.title)}" oninput="state.creator.title=this.value">
               <label>학년<input placeholder="예) 6학년" value="${escapeHtml(c.gradeText||'')}" oninput="state.creator.gradeText=this.value"></label>
               <label>과목<input placeholder="예) 사회, 역사" value="${escapeHtml(c.subjectText||'')}" oninput="state.creator.subjectText=this.value"></label>
             </div>
             <div class="layout-actions">
               <div class="mq-check-tools" role="group" aria-label="작성한 문항 확인">
                 <button type="button" onclick="mqCheckDraft()" aria-labelledby="mq-form-label" aria-describedby="mq-form-help">
                   ${mqIcon('checkList')}<span><strong id="mq-form-label">${mqLabel.check}</strong>
                   <small id="mq-form-help">빈칸·중복 보기·정답 번호를 바로 확인해요.</small></span>
                 </button>
                 <button type="button" onclick="mnOpen(true)" aria-labelledby="mq-ai-label" aria-describedby="mq-ai-help">
                   ${mqIcon('spark')}<span><strong id="mq-ai-label">${mqLabel.aiReview}</strong>
                   <small id="mq-ai-help">정답·해설이 맞는지, 학년에 적합한지 물어봐요.</small></span>
                 </button>
               </div>
               ${MnDrive.editor()}
             </div>
           </div>

           <div class="space-y-3">
             ${cqPageBar(c)}
             ${renderInsertQuestionBar(cqPageStart(c))}
             ${c.draftQuestions.slice(cqPageStart(c),cqPageStart(c)+40).map((q, rel) => {
               const idx=cqPageStart(c)+rel;
               const isRevival = q.stage === 'revival';
               return `
                 <div class="p-4 rounded-2xl ${isRevival ? 'bg-rose-50/60 border-2 border-rose-300' : 'bg-slate-50 border border-slate-200'} space-y-3">
                   <div class="flex flex-wrap items-center justify-between gap-2">
                     <div class="flex flex-wrap items-center gap-2">
                       <span class="px-2.5 py-1 rounded-lg ${isRevival ? 'bg-rose-600 text-white' : 'bg-blue-100 text-blue-800'} text-xs font-black">
                         문항 ${idx + 1} · ${q.type === 'OX' ? 'OX 퀴즈' : '4지선다'}
                       </span>
                       <!-- 본 문제 / 패자부활전 구분 선택 버튼 -->
                       <div class="inline-flex rounded-xl bg-white p-0.5 border border-slate-300">
                         <button onclick="updateDraftQuestionField(${idx}, 'stage', 'main')" class="px-2.5 py-1 rounded-lg text-[.6875rem] font-extrabold transition ${!isRevival ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}">본 문제</button>
                         <button onclick="updateDraftQuestionField(${idx}, 'stage', 'revival')" class="px-2.5 py-1 rounded-lg text-[.6875rem] font-extrabold transition ${isRevival ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-rose-50'}">🔥 패자부활전</button>
                       </div>
                     </div>
                     <button onclick="removeDraftQuestion(${idx})" class="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-xs font-extrabold text-rose-600">삭제</button>
                   </div>
                   <input type="text" value="${escapeHtml(q.question)}" oninput="updateDraftQuestionField(${idx}, 'question', this.value)" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold" />
                   <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                     ${q.options.map((opt, oIdx) => `
                       <div class="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border ${q.answerIndex === oIdx ? 'border-emerald-500 ring-1 ring-emerald-200' : 'border-slate-200'}">
                         <input type="radio" name="ans_${idx}" ${q.answerIndex === oIdx ? 'checked' : ''} onchange="updateDraftQuestionField(${idx}, 'answerIndex', ${oIdx})" />
                         <input type="text" value="${escapeHtml(opt)}" oninput="updateDraftQuestionField(${idx}, 'option_${oIdx}', this.value)" class="min-w-0 flex-1 text-xs font-bold focus:outline-none" />
                         ${q.answerIndex === oIdx ? '<span class="text-[.625rem] font-black text-emerald-600">정답</span>' : ''}
                       </div>
                     `).join('')}
                   </div>
                   <input type="text" value="${escapeHtml(q.explanation || '')}" oninput="updateDraftQuestionField(${idx}, 'explanation', this.value)" placeholder="해설 입력 (선택)" class="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-600" />
                 </div>
                 ${renderInsertQuestionBar(idx + 1)}
               `;
             }).join('')}
             ${cqPageBar(c)}
           </div>
         </div>
       ` : ''}
     </div>
   `;
 }

function mkOpenEditor(){mkReset("edit");navigate("creator")}
