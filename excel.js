// 엑셀과 편집기 사이의 공통 문항 형식. 정답은 표에서 1부터, 앱에서는 0부터 센다.
const mqColumns=['문제유형','질문내용','보기1','보기2','보기3','보기4','정답번호','해설','단계'];
const mqText=x=>String(x??'').trim();
const mqKey=x=>mqText(x).normalize('NFKC').replace(/\s/g,'').toUpperCase();
const mqRow=q=>[q.type==='4CHOICE'?'4지선다':q.type,q.question,...Array.from({length:4},(_,i)=>q.options[i]??''),q.answerIndex+1,q.explanation??'',q.stage==='revival'?'패자부활전':'본 문제'];
const mqSource=()=>JSON.stringify([state.creator.editingQuizId,state.creator.title,state.creator.draftQuestions]);
let mqReview=null,mqSerial=0;
function downloadExcelTemplate(){
  const a=document.createElement('a');
  a.href='./MnQ-quiz-template.xlsx';a.download='MnQ-quiz-template.xlsx';
  document.body.appendChild(a);a.click();a.remove();
}
function exportQuestionsToExcel(title,questions){
  if(!questions?.length)return showToast('다운로드할 문제가 없습니다.','warning');
  try{
    const sheet=XLSX.utils.aoa_to_sheet([mqColumns,...questions.map(mqRow)]);
    if(sheet)sheet['!cols']=[14,48,16,16,16,16,12,45,16].map(wch=>({wch}));
    const book=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book,sheet,'문항 입력');
    XLSX.writeFile(book,(title||'무브앤퀴즈')+'.xlsx');
  }catch{return showToast('엑셀 내보내기 도구를 불러오지 못했습니다. ‘무브앤퀴즈 파일’로 보관할 수 있습니다.','error')}
}
function mqItem(row,line,id){
  const original=mqColumns.map((_,i)=>String(row[i]??''));
  return {original,cells:original.slice(),line,id,use:true};
}
function mqInspect(item){
  const v=item.cells.map(mqText),[kind,question,,,,,key,explanation,phase]=v;
  const errors=[],notes=[],changes=[];
  const tk=mqKey(kind),ox=['OX','O/X','○×','○X','OX퀴즈'].includes(tk);
  const four=['4지선다','사지선다','4CHOICE','4지선다형'].includes(tk);
  const opts=v.slice(2,6),mark=x=>mqKey(x).replace(/^[○⭕]/,'O').replace(/^[×✕❌]/,'X');
  const optOX=(x,c)=>new RegExp('^'+c+'(?:\\(.*\\))?$').test(mark(x));
  if(!ox&&!four)errors.push('문제유형을 OX 또는 4지선다로 지정하세요.');
  if(!question||['새 문제를 여기에 입력하세요.','[패자부활전] 탈락한 친구들이 다시 도전할 수 있는 문제를 입력하세요.'].includes(question))errors.push('질문을 작성하세요.');
  if(ox){
    if(opts[2]||opts[3])errors.push('OX는 보기 3·4를 비우세요. 네 개를 모두 쓰려면 4지선다로 바꾸세요.');
    if(!opts[0]&&!opts[1])opts.splice(0,2,'O (그렇다)','X (아니다)');
    else if(optOX(opts[0],'X')||optOX(opts[1],'O'))errors.push('보기 1은 O, 보기 2는 X 순서로 맞추고 정답도 확인하세요.');
    else if(opts[0]&&opts[1]&&(!optOX(opts[0],'O')||!optOX(opts[1],'X')))notes.push('보기 1이 참, 보기 2가 거짓을 뜻하는지 확인하세요.');
    if(/[?？]$|어느 것|무엇|고르시오|몇 개/.test(question))notes.push('참과 거짓으로 답할 수 있는 문장인지 확인하세요.');
  }
  const options=opts.slice(0,ox?2:4);
  if(ox||four){
    const missing=options.flatMap((o,i)=>o?[]:[i+1]);
    if(missing.length)errors.push('보기 '+missing.join('·')+'에 내용을 입력하세요.'+(four&&optOX(opts[0],'O')&&optOX(opts[1],'X')?' O와 X만 쓰면 OX로 바꾸세요.':''));
    const present=options.filter(Boolean).map(x=>x.normalize('NFC').replace(/\s+/g,' '));
    if(new Set(present).size!==present.length)errors.push('같은 보기가 있습니다. 서로 다른 보기로 수정하세요.');
    if(four&&options.some((x,i)=>x==='보기 '+(i+1))){
      const placeholders=options.flatMap((x,i)=>x==='보기 '+(i+1)?[i+1]:[]);
      if(item.id?.startsWith('manual_')||placeholders.length===4)errors.push('기본 문구가 남은 보기 '+placeholders.join('·')+'에 내용을 입력하세요.');
      else notes.push('보기 '+placeholders.join('·')+'에 기본 문구가 남아 있는지 확인하세요.');
    }
    if(four&&/모두\s*(골|고르|선택)|두\s*개를\s*(골|고르|선택)/.test(question))notes.push('한 가지만 정답으로 고를 수 있게 질문을 확인하세요.');
  }
  let answer=mark(key).replace(/^([1-4])번$/,'$1');
  if(ox&&['O','X'].includes(answer))answer=answer==='O'?'1':'2';
  if(!/^[1-4]$/.test(answer)||+answer>options.length)errors.push(ox?'정답은 1(O) 또는 2(X)로 지정하세요.':'정답번호는 1~4 중 하나여야 합니다.');
  const stage=mqKey(phase);
  if(!['','MAIN','REVIVAL','본문제','패자부활전'].includes(stage))errors.push('단계를 본 문제 또는 패자부활전으로 선택하세요.');
  const q={id:item.id,question,options,answerIndex:+answer-1,explanation,stage:['REVIVAL','패자부활전'].includes(stage)?'revival':'main',type:ox?'OX':'4CHOICE'};
  const final=errors.length?item.cells:mqRow(q);
  final.forEach((s,j)=>{if(String(s)!==item.original[j])changes.push(mqColumns[j]+'  '+(item.original[j]||'빈칸')+' → '+(s||'빈칸'))});
  return {q,errors,notes,changes};
}
function mqResults(rows){
  const seen=new Map(),results=rows.map(mqInspect);
  rows.forEach((item,i)=>{
    const r=results[i],k=r.q.question.normalize('NFC').replace(/\s+/g,' ');
    if(!k||!item.use)return;
    if(!seen.has(k)){seen.set(k,i);return}
    const j=seen.get(k),prior=results[j];
    const msg=prior.q.options[prior.q.answerIndex]!==r.q.options[r.q.answerIndex]?'같은 질문의 정답이 다릅니다.':'같은 질문입니다.';
    r.notes.push(rows[j].line+' · '+msg);
    if(prior.notes.length<4)prior.notes.push(item.line+' · '+msg);
  });
  return results;
}
function mqTable(table){
  const head=table[0]||[],h=head.map(s=>mqKey(s).replace(/\(.*\)$/,''));
  const headers=[['문제유형','유형'],['질문내용','질문','문제','문제내용'],['보기1'],['보기2'],['보기3'],['보기4'],['정답번호','정답'],['해설','풀이'],['단계']];
  const faults=headers.flatMap((list,j)=>(j>=7&&!h[j])||list.includes(h[j])?[]:[String.fromCharCode(65+j)+'열 '+mqColumns[j]]);
  if(faults.length)return {issue:'1행의 열 이름과 순서를 확인하세요. '+faults.join(', ')};
  const rows=[];
  for(let i=0;i<table.length;i++){
    const row=table[i]||[];
    if(row.slice(9).some(mqText)||[7,8].some(j=>!h[j]&&mqText(row[j])))return {issue:(i+1)+'행에 제목이 없거나 양식 밖에 있는 값이 있습니다. A~I열을 확인하세요.'};
    if(i&&row.some(mqText))rows.push(mqItem(row,(i+1)+'행'));
  }
  return rows.length?{rows}:{issue:'문항이 비어 있습니다. 2행부터 입력하거나 다른 시트를 선택하세요.'};
}
function mqRead(book,index){
  const sheet=book.Sheets[book.SheetNames[index]];
  if(!sheet)throw Error();
  if(sheet['!ref']){
    const end=XLSX.utils.decode_range(sheet['!ref']).e;
    if(end.c>50)return {issue:'빈 열을 정리하고 양식의 A~I열을 확인하세요.'};
  }
  const invalid=Object.keys(sheet).filter(k=>/^[A-Z]+\d+$/.test(k)&&(sheet[k]?.f!=null||sheet[k]?.F!=null||sheet[k]?.t==='e'));
  if(invalid.length)return {issue:'수식이나 오류가 있는 셀 '+invalid.slice(0,8).join(', ')+' 등 '+invalid.length+'개를 확인하고 값만 붙여 넣어 주세요.'};
  if(sheet['!ref']&&XLSX.utils.decode_range(sheet['!ref']).e.r>5000){
    const rows=[];
    for(const [name,cell] of Object.entries(sheet)){
      if(!/^[A-Z]+\d+$/.test(name)||!cell||cell.t==='z')continue;
      const {r,c}=XLSX.utils.decode_cell(name);
      if(!rows[r])rows[r]=[];
      rows[r][c]=XLSX.utils.format_cell(cell);
    }
    return mqTable(rows);
  }
  return mqTable(XLSX.utils.sheet_to_json(sheet,{header:1,range:0,blankrows:true,raw:false,defval:''}));
}
function mqDirty(){
  return mqReview?.rows.some(x=>(mqReview.proposals?x.use:!x.use)||x.cells.some((v,i)=>x.original[i]!==v));
}
function mqSwitchSheet(index,initial=false){
  const p=mqReview;
  if(!initial&&mqDirty()&&!window.confirm('점검 중 수정한 내용과 선택을 지우고 다른 시트를 열까요?'))return mqRefresh();
  let part;
  try{part=mqRead(p.book,index)}catch{part={issue:'이 시트를 읽을 수 없습니다. 다른 시트를 선택하세요.'}}
  Object.assign(p,{index,rows:[],issue:'',filter:'all',page:0,edit:-1},part);
  mqRefresh();
}
function handleExcelUpload(e,direct=false){
  const input=e.target,file=input.files?.[0];
  if(!file)return;
  input.value='';
  const serial=++mqSerial,original=mqSource(),snapshot=mqDraftSnapshot();
  if(file.size>8*1024*1024)return showToast('파일을 8MB 이하로 나눠 주세요.','error');
  const reader=new FileReader();
  reader.onerror=()=>showToast('파일을 읽을 수 없습니다.','error');
  reader.onload=ev=>{
    if(serial!==mqSerial||!input.isConnected)return;
    if(snapshot!==mqDraftSnapshot())return showToast('편집 중인 내용이 달라졌어요. 파일을 다시 선택하세요.','warning');
    try{
      const data=new Uint8Array(ev.target.result);
      let book;
      if(/\.csv$/i.test(file.name)){
        let csv;
        try{csv=new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{csv=new TextDecoder('euc-kr').decode(data)}
        book=XLSX.read(csv,{type:'string',raw:true});
      }else book=XLSX.read(data,{type:'array',cellFormula:true});
      if(!book.SheetNames.length)throw Error();
      if(direct&&!mkCollect()){
        if(mqExcelDraft(book,file.name.replace(/\.[^/.]+$/,'')||'새 퀴즈'))return;
        showToast(book.SheetNames.length>1?'시트가 여러 개예요. 사용할 시트를 선택하세요.':'엑셀에서 수정할 부분을 확인해 주세요.','warning');
        if(state.route!=='creator')navigate('creator');
      }
      mqReview={book,title:file.name.replace(/\.[^/.]+$/,''),source:original,rows:[]};
      mqSwitchSheet(0,true);
    }catch{mqReview=null;showToast('파일을 읽지 못했습니다. 엑셀 파일 형식과 인터넷 연결을 확인하세요.','error')}
  };
  reader.readAsArrayBuffer(file);
}
function mqStart(rows,title,manual=false){
  ++mqSerial;
  mqReview={rows,title,manual,source:mqSource(),filter:'all',page:0,edit:-1};
  mqRefresh();
}
function mqDraftRows(){
  return state.creator.draftQuestions.map((q,i)=>mqItem(mqRow(q),(i+1)+'번',q.id));
}
function mqCheckDraft(){
  mqStart(mqDraftRows(),state.creator.title||'작성 중인 퀴즈',true);
}
function mqCommit(append=false){
  const p=mqReview,c=state.creator;
  if(!p||p.issue||p.edit>=0||p.source!==mqSource())return showToast('편집기 상태를 확인하고 다시 점검하세요.','warning');
  const rows=p.rows.filter(r=>r.use),checked=rows.map(mqInspect);
  if(!rows.length||checked.some(r=>r.errors.length))return showToast('선택한 문항의 오류를 먼저 해결하세요.','error');
  if(p.proposals)return mnMerge(p,rows,checked);
  if(p.fromBank){p.quizTags=mkTags(rows);p.title=mkBankTitle(p.quizTags,rows.length)}
  if(!p.manual&&mkCollect())return mkAdd(p,rows,checked.map(r=>r.q));
  if(p.manual){
    if(rows.length<p.rows.length&&!window.confirm('선택하지 않은 '+(p.rows.length-rows.length)+'문항을 편집기에서 제외할까요?'))return;
  }else if(!append&&!replaceDraftOK())return;
  const prefix='xl_'+Date.now()+'_'+(++mqSerial)+'_';
  const list=checked.map(({q},i)=>({...q,id:q.id??prefix+i}));
  if(!p.manual&&!append){c.editingQuizId=null;c.title=p.title;mqSetTags(p.quizTags||{grade:p.assist?.grade,categories:p.assist?.parsed?[p.assist.parsed.subject]:[]})}
  c.draftQuestions=append&&!p.manual?c.draftQuestions.concat(list):list;
  mkReset('edit');mqReview=null;render();
  document.getElementById('draft-questions-section')?.scrollIntoView({block:'start'});
  showToast(list.length+'문항을 반영했습니다. 확인 후 보관함에 저장하세요.','success');
}

// 파일 열기는 편집용 초안만 만든다. 기존 파일 ID와 드라이브 연결 정보는 가져오지 않는다.
function mqOpenPanel(){
  return `<section class="mq-open-files" aria-label="파일에서 퀴즈 열기">
    <div><strong>파일에서 퀴즈 열기</strong><p>${mkCollect()?'파일에서 원하는 문항을 골라 모으세요.':'문항을 바로 열어 보고, 보관하려면 저장하세요.'}</p></div>
    <div class="mq-file-options">
      <button type="button" onclick="document.getElementById('mq-open-json').click()">${mqIcon('upload')}${mqLabel.openQuiz}</button>
      <input type="file" id="mq-open-json" hidden accept=".json,application/json" onchange="mqOpenJSON(this)">
      <button type="button" onclick="document.getElementById('mq-open-xlsx').click()">${mqIcon('upload')}${mqLabel.openExcel}</button>
      <input type="file" id="mq-open-xlsx" hidden accept=".xlsx,.xls,.csv" onchange="handleExcelUpload(event,true)">
    </div>
  </section>`;
}
function mqDraftSnapshot(){
  return JSON.stringify([mqSource(),state.creator.gradeText,state.creator.subjectText]);
}
function mqFileDraft(list){
  if(MnDrive.isBusy())return showToast('진행 중인 작업이 끝나면 파일을 다시 열어 주세요.','warning');
  const collect=mkCollect();
  const replace=!collect&&mqDirtyEditor();
  const load=(item)=>{
    if(collect)return mkReviewQuiz(item,'파일');
    mkReset('edit');
    const c=state.creator;
    mqReview=null;mqSetTags(item);
    Object.assign(c,{editingQuizId:null,title:item.title,draftQuestions:item.questions,mainMode:'manual'});
    navigate('creator');mqScrollEdit();
    showToast('「'+item.title+'」 '+item.questions.length+'문항을 열었습니다. 보관함에는 아직 저장하지 않았어요.','success');
  };
  if(list.length===1&&!replace)return load(list[0]);
  const d=document.getElementById('mq-file-dialog');
  if(d.open)return;
  d.innerHTML=`<form><h2 id="mq-file-title">${list.length>1?'열 퀴즈를 선택하세요':'파일에서 퀴즈 열기'}</h2>
    ${list.length>1?'<label for="mq-pick-quiz">퀴즈 '+list.length+'개</label><select id="mq-pick-quiz"></select>':'<strong>'+escapeHtml(list[0].title)+'</strong>'}
    <p>${replace?'작성 중인 「'+escapeHtml(state.creator.title||'제목 없는 퀴즈')+'」의 저장하지 않은 변경은 사라집니다. 계속할까요?':collect?'선택한 퀴즈에서 모을 문항을 고릅니다.':'선택한 퀴즈만 편집기에 열립니다.'}</p>
    <div><button type="button">취소</button><button type="submit">${replace?'기존 초안을 닫고 열기':'열기'}</button></div>
  </form>`;
  const sel=d.querySelector('select');
  if(sel)list.forEach((q,i)=>sel.add(new Option((i+1)+'. '+q.title+' · '+q.questions.length+'문항',String(i))));
  const close=()=>{d.close();d.replaceChildren();d.oncancel=null};
  d.oncancel=e=>{e.preventDefault();close()};
  d.querySelector('[type=button]').onclick=close;
  d.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const item=list[sel?Number(sel.value):0];
    close();if(item)load(item);
  };
  d.showModal();
  (sel||d.querySelector('button')).focus();
}
async function mqOpenJSON(input){
  const file=input.files?.[0];input.value='';
  if(!file)return;
  const before=mqDraftSnapshot(),serial=++mqSerial;
  if(file.size>32*1024*1024)return showToast('32MB 이하의 무브앤퀴즈 파일을 선택하세요.','error');
  try{
    const data=await file.text();
    if(serial!==mqSerial||!input.isConnected)return;
    if(before!==mqDraftSnapshot())return showToast('편집 중인 내용이 달라졌어요. 파일을 다시 선택하세요.','warning');
    const list=QuizStore.unpack(data);
    mqFileDraft(list);
  }catch{showToast('무브앤퀴즈에서 내려받은 파일(.json)을 선택하세요. 기존 문항은 그대로입니다.','error')}
}
function mqExcelDraft(book,title){
  if(book.SheetNames.length!==1)return false;
  let part;
  try{part=mqRead(book,0)}catch{return false}
  if(part.issue)return false;
  const checked=mqResults(part.rows);
  if(checked.some(r=>r.errors.length))return false;
  const questions=checked.map(({q},i)=>({...q,id:'file_'+mqSerial+'_'+i}));
  mqFileDraft([{title,questions}]);
  return true;
}

