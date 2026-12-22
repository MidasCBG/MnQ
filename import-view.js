function mqRefresh(anchor='mq-top'){
  render();
  const target=document.getElementById(anchor)||document.getElementById('mq-top');
  target?.focus({preventScroll:true});
  target?.scrollIntoView({block:'nearest'});
}
function mqCancel(){
  if(mqDirty()&&!window.confirm('문항 형식 점검에서 바꾼 내용을 버리고 돌아갈까요?'))return;
  if(maker.page==='mix')maker.collect=false;
  mnAssist=mqReview?.assist??null;
  mqReview=null;render();
}
function mqChoose(i,value){
  mqReview.rows[i].use=value;mqRefresh('mq-row-'+i);
}
function mqEdit(i){
  const previous=mqReview.edit;
  mqReview.edit=i;mqRefresh('mq-row-'+(i<0?previous:i));
}
function mqReset(i){
  const row=mqReview.rows[i];
  row.cells=row.original.slice();mqEdit(i);
}
function mqFilter(filter,page=0){
  Object.assign(mqReview,{filter,page,edit:-1});mqRefresh();
}
function mqSelectValid(){
  for(const row of mqReview.rows)row.use=!mqInspect(row).errors.length;
  mqRefresh();
}
function mqFields(row,i){
  const h=escapeHtml;
  const field=(j,title,values)=>{
    const value=row.cells[j],handler='mqReview.rows['+i+'].cells['+j+']=this.value';
    if(values){
      const items=values.includes(value)?values:[value,...values];
      return `<label>${title}<select onchange="${handler}">${items.map(s=>`<option value="${h(s)}" ${s===value?'selected':''}>${h(s||'선택하세요')}</option>`).join('')}</select></label>`;
    }
    return `<label class="${[1,7].includes(j)?'mq-wide':''}">${title}<textarea rows="${j===1?2:1}" oninput="${handler}">${h(value)}</textarea></label>`;
  };
  return `<div class="mq-fields">
    ${field(0,'문제유형',['OX','4지선다'])}
    ${mqReview.proposals?'<p>기존 문항의 단계가 유지됩니다.</p>':field(8,'단계 · 공란은 본 문제',['','본 문제','패자부활전'])}
    ${field(1,'질문')}
    ${[2,3,4,5].map(j=>field(j,'보기 '+(j-1))).join('')}
    ${field(6,'정답번호',['1','2','3','4'])}
    <p>OX의 정답은 1번이 O, 2번이 X입니다. 보기 네 칸을 모두 비우면 O와 X가 채워집니다.</p>
    ${field(7,'해설 · 선택')}
  </div><div class="mq-line"><button class="mq-primary" onclick="mqEdit(-1)">수정 후 다시 점검</button><button onclick="mqReset(${i})">이 문항 원래대로</button></div>`;
}
function mqCard(p,i,r){
  const row=p.rows[i],h=escapeHtml,editing=p.edit===i;
  const {q,errors,notes,changes}=r;
  const pass=!errors.length,tag=pass?(notes.length?'확인 권장':'통과'):'수정 필요';
  const values=pass?mqRow(q):row.cells;
  const choices=values.slice(2,6).map((v,j)=>v!==''?`<span class="${pass&&j===q.answerIndex?'mq-right':''}">${j+1}. ${h(v)}${pass&&j===q.answerIndex?' ✓':''}</span>`:'').join('');
  return `<article tabindex="-1" id="mq-row-${i}" class="${!row.use?'mq-off':pass?'':'mq-bad'}">
    <div class="mq-line">
      <label><input type="checkbox" ${row.use?'checked':''} onchange="mqChoose(${i},this.checked)"> ${row.line} ${p.proposals?(row.use?'수정안 선택':'원문 유지'):(row.use?'포함':'제외')}</label>
      <strong class="${pass?notes.length?'mq-warn':'mq-good':'mq-error'}">${tag}</strong>
      <span>${h(values[0]||'유형 미정')} · ${h(values[8]||'본 문제')}</span>
      ${editing?'':`<button style="margin-left:auto" onclick="mqEdit(${i})" aria-label="${row.line} 수정">수정</button>`}
    </div>
    <h3>${h(row.cells[1]||'질문 없음')}</h3>
    ${row.reason?`<p class="mn-feedback">답변의 의견 · ${h(row.reason)}</p>`:''}
    ${errors.map(x=>`<p class="mq-error">${h(x)}</p>`).join('')}
    ${notes.map(x=>`<p class="mq-warn">${h(x)}</p>`).join('')}
    ${editing?mqFields(row,i):`<div class="mq-line mq-options">${choices}<b>정답 ${h(values[6]||'미입력')}</b></div>
      ${values[7]?`<p>해설 · ${h(values[7])}</p>`:''}
      ${changes.length?`<details ${p.proposals?'open':''}><summary>원본과 비교 · ${changes.length}곳 변경</summary>${changes.map(s=>`<p>${h(s)}</p>`).join('')}</details>`:''}`}
  </article>`;
}
function renderImportPanel(){
  const p=mqReview,h=escapeHtml;
  const head=`<div class="page-shell mq-review">
    <div class="mq-banner" id="mq-top" tabindex="-1">
      <div class="mq-line"><h2>${p.proposals?'Gemini 수정안 비교':mqLabel.check}</h2><button style="margin-left:auto" onclick="mqCancel()">${p.assist?'답변으로 돌아가기':'취소하고 돌아가기'}</button></div>
      <div class="mq-line"><strong>${h(p.title)}</strong>
      ${p.book?`<label>시트 <select onchange="mqSwitchSheet(Number(this.value))">${p.book.SheetNames.map((name,i)=>`<option value="${i}" ${i===p.index?'selected':''}>${h(name)}</option>`).join('')}</select></label>`:''}</div>
      <p>${p.proposals?'선택한 수정안만 적용하며 나머지 문항은 원문을 유지합니다. ':''}이 기기에서 문항 형식을 확인합니다. 정답의 정확성과 해설은 선생님이 검토해 주세요.</p>
    </div>${cqBanner(p)}`;
  if(p.issue)return head+`<article role="alert"><h3>시트를 확인해 주세요</h3><p>${h(p.issue)}</p></article></div>`;
  const rows=p.rows,all=mqResults(rows),bad=r=>r.errors.length>0;
  const flags={all:()=>true,error:bad,note:r=>r.notes.length>0&&!bad(r),off:(_,i)=>!rows[i].use};
  const names={all:'전체',error:'수정 필요',note:'확인 권장',off:p.proposals?'원문 유지':'제외'};
  const visible=all.map((_,i)=>i).filter(i=>flags[p.filter](all[i],i));
  const count=rows.filter(x=>x.use).length,left=all.filter((r,i)=>bad(r)&&rows[i].use).length;
  const pages=Math.max(1,Math.ceil(visible.length/10));p.page=Math.min(p.page,pages-1);
  const blocked=(!count||left||p.edit>=0)?'disabled':'';
  const collecting=mkCollect()&&!p.manual;
  const existing=!collecting&&!p.manual&&state.creator.draftQuestions.length>0;
  const apply=`<div class="mq-line mq-apply" aria-live="polite"><strong>${count}문항 선택</strong>
    <span class="${left?'mq-error':'mq-good'}">${p.edit>=0?'수정 후 다시 점검을 눌러 주세요.':left?'선택 중 '+left+'문항 수정 필요':count?'반영 가능':'문항을 선택하세요.'}</span>
    ${existing?`<button ${blocked} onclick="mqCommit(true)">기존 문항 뒤에 추가</button>`:''}
    <button class="mq-primary" ${blocked} onclick="mqCommit()">${collecting?'모은 문제에 추가':p.proposals?'선택한 수정안 반영':existing?'기존 문항 교체':'편집기에 반영'}</button></div>`;
  return head+`<div class="mq-line mq-tools">
    ${Object.keys(flags).map(key=>`<button aria-pressed="${p.filter===key}" onclick="mqFilter('${key}')">${names[key]} ${all.filter(flags[key]).length}</button>`).join('')}
    <button onclick="mqSelectValid()" style="margin-left:auto">오류 없는 문항만 선택</button>
    <button onclick="mqReview.rows.forEach(r=>r.use=true);mqRefresh()">모두 선택</button><button onclick="mqReview.rows.forEach(r=>r.use=false);mqRefresh()">모두 해제</button></div>
    ${apply}
    ${visible.length?visible.slice(p.page*10,p.page*10+10).map(i=>mqCard(p,i,all[i])).join(''):'<article>해당 문항이 없습니다. 전체를 눌러 결과를 확인하세요.</article>'}
    ${pages>1?`<div class="mq-line"><button ${p.page?'':'disabled'} onclick="mqFilter(mqReview.filter,${p.page-1})">이전</button>${p.page+1} / ${pages}<button ${p.page+1<pages?'':'disabled'} onclick="mqFilter(mqReview.filter,${p.page+1})">다음</button></div>`:''}
    ${visible.length>1?apply:''}
  </div>`;
}
