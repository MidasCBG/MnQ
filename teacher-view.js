function mnPlanNote(a){
  const p=a.parsed;
  if(p?.split&&p.s===a.topic&&p.count===a.count&&p.kind===a.kind)
    return 'OX '+p.split[0]+'개와 4지선다 '+p.split[1]+'개로 구성해요. 문항이 많으면 나누어 요청해요.';
  return (a.kind==='혼합'?'OX와 4지선다를 번갈아 출제해요. ':'')+'문항이 많으면 나누어 요청해요.';
}
function mnUpdateNote(){
  const el=document.getElementById('mn-plan-note');
  if(el)el.textContent=mnPlanNote(mnAssist);
}
function mnView(){
  const a=mnAssist,h=escapeHtml;
  const option=(value,selected)=>`<option ${value===selected?'selected':''}>${h(value)}</option>`;
  const draft=state.creator.draftQuestions;
  const header=`<div class="page-shell mq-review mn-flow">
    <div class="mq-banner" id="mn-head" tabindex="-1">
      <div class="mq-line"><h2>${a.review?mqLabel.aiReview:mqLabel.ai}</h2>
      <button onclick="if(mnLeave())render()" style="margin-left:auto">${a.review?'편집기로 돌아가기':'출제 요청으로 돌아가기'}</button></div>
      <p>Gemini 무료 계정으로도 이용할 수 있어요. 별도 결제나 API 키 설정이 필요 없어요.</p>
    </div>
    <div class="mn-why">
      <strong>왜 Gemini에 직접 붙여넣나요?</strong>
      <p>Google 로그인만으로는 무브앤퀴즈가 선생님의 Gemini 무료 사용량을 쓸 수 없어요. 선생님이 Gemini에서 직접 전송하면 그 계정의 한도가 적용됩니다. 답변을 가져오면 무브앤퀴즈가 문항과 보기를 자동으로 정리해 드려요.</p>
    </div>`;
  const warning='<div id="mn-warning" role="alert" tabindex="-1" class="mq-error"></div>';
  const progress=a.total&&(a.total>a.tasks?.length||a.done?.length)?`<article class="cq-info"><strong>전체 ${a.total}문항 · ${a.done?.length||0}문항 받음</strong><p>이번 묶음만 Gemini에 요청하세요. 답변을 붙여넣으면 다음 묶음이 준비됩니다. 이번 묶음은 ${a.tasks?.length||0}문항입니다.</p>${a.done?.length?'<button onclick="mnPartial()">받은 문항부터 점검</button>':''}</article>`:'';
  if(!a.prompt)return header+progress+`<article>
    <div class="mq-line">
      <h3>${a.review?'검토할 문항 선택':'출제 조건 확인'}</h3>
    </div>
    <p class="mn-steps">${a.review?'정답과 해설, 학년 수준을 검토할 문항을 선택하세요.':'학년, 문항 수, 유형과 주제를 확인하세요.'} <strong>복사하고 Gemini 열기</strong>를 누른 뒤 새 채팅에 붙여넣고 전송하세요.</p>
    <div class="mq-fields">
      <label>대상 학년<select onchange="mnAssist.grade=this.value">${Array.from({length:6},(_,i)=>option('초등학교 '+(i+1)+'학년',a.grade)).join('')}</select></label>
      ${a.review?`<p><strong id="mn-count">${a.selected.size}개 선택</strong> · 많이 선택하면 나눠서 검토합니다 <button onclick="mnAssist.selected=new Set(state.creator.draftQuestions.map((_,i)=>i));render()">전체 선택</button> <button onclick="mnAssist.selected.clear();render()">선택 해제</button></p>`:`
      <label>희망 문항 수<input type="number" min="1" value="${a.count}" oninput="mnAssist.count=Number(this.value);mnUpdateNote()"></label>
      <label>문제유형<select onchange="mnAssist.kind=this.value;mnUpdateNote()">${['OX','4지선다','혼합'].map(k=>option(k,a.kind)).join('')}</select></label>
      <p id="mn-plan-note">${mnPlanNote(a)}</p>
      <label class="mq-wide">주제와 조건<textarea rows="3" maxlength="1600" placeholder="예) 초등 수학 원의 넓이, 원주율은 3.14로 계산" oninput="mnAssist.topic=this.value;mnUpdateNote()">${h(a.topic)}</textarea></label>`}
    </div>
    ${a.review?(draft.length?`<div class="mn-list">${draft.map((q,i)=>`<label><input type="checkbox" ${a.selected.has(i)?'checked':''} onchange="mnChoose(${i},this)"> ${i+1}번 · ${h(q.question)}</label>`).join('')}</div>`:
      '<p class="mq-warn">편집기에서 직접 문항을 작성하거나 엑셀을 불러온 뒤 편집기에 반영해 주세요.</p>'):''}
    <p class="mn-scope">${a.review?'선택한 문항의 질문·보기·정답·해설과 학년만 요청문에 넣습니다.':'입력한 주제와 출제 조건만 요청문에 넣습니다.'} 학생 이름, 연락처, 성적은 빼 주세요. <strong>Gemini에서 전송을 눌러야 질문이 전달됩니다.</strong></p>
    ${warning}
    <div class="mq-line">
      <button class="mq-primary" onclick="mnQuick()" ${a.review&&!draft.length?'disabled':''}>복사하고 Gemini 열기 ↗</button>
      <button onclick="mnPrepare()" ${a.review&&!draft.length?'disabled':''}>요청문 먼저 보기</button>
    </div>
  </article></div>`;
  const summary=a.review?'선택한 '+(a.tasks?.length||0)+'문항 검토':a.grade+' · '+a.kind+' '+a.count+'문항';
  const transfer=`<article>
    <h3 class="mn-step"><span>1</span>Gemini에서 붙여넣고 전송</h3>
    <p class="mn-overview">${h(summary)}${a.review?'':' · '+h(a.topic.slice(0,85))+(a.topic.length>85?'…':'')}</p>
    <p id="mn-status" role="status">${mnMessage(a.transfer)}</p>
    <details id="mn-full" ${a.transfer==='manual'||(!a.transfer&&!a.done?.length)?'open':''}>
      <summary>복사할 요청문 보기</summary>
      <textarea aria-label="Gemini 요청문" id="mn-prompt" rows="6" readonly>${h(a.prompt)}</textarea>
      <p>직접 복사하려면 요청문을 선택한 뒤 <kbd>Ctrl + C</kbd>를 누르세요.</p>
    </details>
    <div class="mq-line">
      <button id="mn-copy" class="${a.transfer?'':'mq-primary'}" ${a.busy?'disabled':''} onclick="mnQuick()">${a.transfer?'다시 복사하고 Gemini 열기':'복사하고 Gemini 열기'} ↗</button>
      <button onclick="mnBack()">조건 수정</button>
    </div>
    <p><a class="mn-link" id="mn-gemini" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="https://gemini.google.com/app">Gemini 직접 열기 ↗</a></p>
    <p>사용할 Google 계정을 확인하고 새 채팅에 <kbd>Ctrl + V</kbd>로 붙여넣은 뒤 전송하세요. 휴대기기에서는 입력란을 길게 누르세요.</p>
    <details><summary>로그인이나 사용 한도 안내가 뜨면?</summary>
      <p>Gemini에서 사용할 계정으로 로그인하세요. 학교 계정은 기관 설정에 따라 사용이 제한될 수 있습니다. 한도에 도달하면 Gemini에 표시된 안내에 따라 나중에 다시 시도하세요.</p>
    </details>
  </article>`;
  return header+progress+`<div class="mn-columns ">${transfer}
    <article>
      <h3 class="mn-step"><span>2</span>답변을 여기에 붙여넣기</h3>
      <p>Gemini 답변의 <strong>코드 복사</strong> 또는 <strong>복사</strong>를 누르세요. 아래 칸에 붙여넣으면 바로 문항을 점검합니다.</p>
      <textarea id="mn-answer" rows="5" aria-label="답변" placeholder="이곳을 누르고 Ctrl + V 또는 길게 눌러 붙여넣기" oninput="mnReply(this,event)" spellcheck="false" maxlength="80000">${h(a.reply)}</textarea>
      ${warning}
      <div class="mq-line"><button class="mq-primary" onclick="mnRead()">답변 점검하기</button>
      <button onclick="mnClearReply()">답변 지우기</button></div>
      <p>자동으로 넘어가지 않으면 답변 점검하기를 누르세요. 정답과 해설을 확인한 뒤 선택한 문항만 반영하세요.</p>
    </article></div>
    <p class="mn-foot">완료 전까지 이 탭을 열어 두세요. 공용 PC에서는 사용 후 Gemini에서 로그아웃하고 클립보드를 비워 주세요.</p></div>`;
}
