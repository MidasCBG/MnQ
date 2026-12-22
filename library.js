let library, memoryOnly=false;
function loadPersistedData() {
  let db;
  try { db=window.localStorage; } catch {}
  library=QuizStore.open(db,SAMPLE_QUIZZES);
  state.quizzes=library.rows;
  state.selectedQuizId=state.quizzes[0].id;
  loadUserGamePrefs();
}
const prefKey='mq_prefs_local_v130';
function loadUserGamePrefs() {
  let storedMirrors;
  try {
    let saved=localStorage.getItem(prefKey);
    if(saved===null) {
      let email;
      try {email=JSON.parse(localStorage.getItem('mq_auth_v1'))?.user?.email} catch {}
      if(typeof email==='string' && email) saved=localStorage.getItem('mq_user_game_prefs_'+email.toLowerCase().trim());
      saved??=localStorage.getItem('mq_user_game_prefs_guest_default');
    }
    const prefs=JSON.parse(saved||'{}');
    storedMirrors=prefs.cameraMirrors;
    if(prefs.headBadgeGapPx===undefined && Number.isFinite(prefs.headBadgeOffsetPx) && prefs.headBadgeOffsetPx!==36)
      prefs.headBadgeGapPx=Math.min(66,Math.max(0,prefs.headBadgeOffsetPx-14));
    for(const [name,def] of Object.entries(DEFAULT_USER_PREFS)){
      const v=prefs[name];
      if(def===null ? Number.isFinite(v) : typeof v===typeof def && (typeof v!=='number'||Number.isFinite(v)))
        state.game[name]=v;
    }
    if(!Object.hasOwn(THEME_CONFIGS,state.game.theme)) state.game.theme='classic';
  } catch {}
  MnCams.loadMirrors(storedMirrors);
  state.game.timeLeft=state.game.solveTimeSec;
  state.game.revealTimeLeft=state.game.revealMoveTimeSec;
}
function saveUserGamePrefs() {
  if(isStudentDisplayMode)return;
  try {
    const data=Object.fromEntries(Object.keys(DEFAULT_USER_PREFS).map(k=>[k,state.game[k]]));
    localStorage.setItem(prefKey,JSON.stringify({...data,...MnCams.mirrorPrefs()}));
  } catch { showToast('설정을 저장할 수 없어 이번 화면에서만 적용합니다.','warning'); }
}
function storageNotice() {
  if(library.mode==='ready') return '';
  if(memoryOnly)return '<div class="mq-warning" role="alert">이번 창에서만 사용할 수 있습니다. 닫기 전에 파일로 백업하세요.</div>';
  const msg=library.mode==='damaged'?'보관함을 읽지 못해 원본을 보호하고 있습니다.':'브라우저 저장소에 접근할 수 없습니다.';
  return '<div class="mq-warning" role="alert">'+msg+' 지금은 예시만 보입니다. 초안은 파일로 보관하세요. <button onclick="navigate(\'library\')">복원 방법 보기</button></div>';
}
function downloadQuizFile(text,label,quizTitle='') {
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download=(quizTitle?quizTitle.replace(/[\x00-\x1f\\/:*?"<>|]/g,' ').trim().slice(0,85):'MnQ-'+label)+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function backupLibrary(id) {
  try {
    const items=id?state.quizzes.filter(q=>q.id===id):state.quizzes;
    downloadQuizFile(QuizStore.pack(items),id?'quiz':'library',id?items[0].title:'');
  } catch(err){showToast(err.message,'error')}
}
function libraryTools() {
  const ready=library.mode==='ready'||memoryOnly,damaged=library.mode==='damaged';
  return `${mqBinView()}<details id="mq-transfer" class="mq-tools" ${ready?'':'open'}><summary>${mqLabel.backup}</summary>
    <p>여러 퀴즈를 한 파일로 보관하거나 이 브라우저에 추가할 수 있어요. 한 개만 편집하려면 위의 ‘무브앤퀴즈 파일 열기’를 누르세요. 퀴즈 제목과 문항, 정답, 해설, 패자부활전 구분이 함께 담겨요. 수업 설정과 작성 중인 내용은 제외됩니다.</p>
    <div class="mq-actions">
    ${ready?'<button class="mq-primary" onclick="backupLibrary()">전체 퀴즈 파일 받기</button>':''}
    ${damaged?'<button onclick="downloadQuizFile(library.original,\'raw\')">손상 원본 따로 받기</button>':''}
    <button onclick="document.getElementById('restore-input').click()">백업 파일에서 보관함 복원</button>
    <input id="restore-input" type="file" accept=".json,application/json" hidden onchange="readBackupFile(this)">
    <button onclick="recoverLocal('previous')">마지막 저장 전 상태 확인</button>
    </div>
    <details><summary>예전 버전에서 저장한 퀴즈 찾기</summary>
    <p>예전 ‘Drive 저장’으로 남긴 퀴즈를 이 브라우저에서 찾아요. 당시 이메일을 입력하세요. 외부로 전송하지 않습니다.</p>
    <div class="mq-actions"><input autocomplete="off" id="old-name" type="email" aria-label="이전 저장 시 사용한 이메일" placeholder="이전 이메일"><button onclick="recoverLocal('legacy')">찾기</button></div></details>
    <p role="status" id="restore-feedback"></p>
  </details>`;
}
function feedback(text) {
  const area=document.getElementById('restore-feedback');
  if(area){area.textContent=text;const box=document.getElementById('mq-transfer');if(box)box.open=true}
  else showToast(text,'warning');
}
async function readBackupFile(input){
  const file=input.files?.[0];input.value='';
  if(!file)return;
  try {
    if(file.size>32*1024*1024)throw Error('32MB 이하의 백업을 선택하세요.');
    const data=QuizStore.unpack(await file.text());
    if(input.isConnected)previewRestore(data);
  }catch(err){feedback(err.message)}
}
function recoverLocal(which) {
  try {
    const name=document.getElementById('old-name').value.trim();
    if(which==='legacy'&&!name)throw Error('이전에 사용한 이메일을 입력하세요.');
    previewRestore(library.readOld(which,name));
  }catch(err){feedback(err instanceof SyntaxError?'이전 사본을 읽을 수 없습니다.':err.message)}
}
function writeError(err) {
  if(err.name==='QuotaExceededError')return '저장 공간이 부족합니다. ‘파일로 다운로드’를 이용하세요.';
  return err.message || '저장하지 못했습니다. 초안을 먼저 내려받으세요.';
}
function previewRestore(items) {
  const recovery=library.mode==='damaged';
  const plan=QuizStore.merge((library.mode==='ready'||memoryOnly)?state.quizzes:[],items);
  if(!plan.added)return feedback('모든 퀴즈가 이미 보관함에 있습니다.');
  const msg=[recovery?'손상 원본을 따로 보존하고 보관함을 복구합니다.':'기존 퀴즈는 그대로 두고 새 항목만 추가합니다.',
    '추가 '+plan.added+'개 · 중복 제외 '+plan.skipped+'개 · 원본을 남기고 새로 추가할 사본 '+plan.copies+'개',
    ...plan.items.slice(-plan.added).slice(0,4).map(q=>'• '+q.title.slice(0,55)+' ('+q.questions.length+'문항)')];
  if(plan.added>4)msg.push('외 '+(plan.added-4)+'개');
  if(library.mode==='unavailable')msg.push('저장소 접근이 차단되어 창을 닫으면 사라집니다.');
  if(!window.confirm(msg.join('\n')+'\n계속하시겠어요?'))return feedback('복원을 취소했습니다.');
  try {
    const first=plan.items.length-plan.added;
    state.quizzes=library.mode==='unavailable'?plan.items:library.commit(plan.items,recovery);
    memoryOnly=library.mode==='unavailable';
    state.selectedQuizId=state.quizzes[first].id;
    mqSwitch('local');
    feedback(library.mode==='unavailable'?'이번 창에만 불러왔습니다.':plan.added+'개를 보관함에 추가했습니다.');
  }catch(err){feedback(writeError(err))}
}
const mqShelf={tab:'local',query:'',sort:'recent'};
function mqSwitch(tab){
  mqShelf.tab=tab==='drive'&&MnDrive.connected()?'drive':'local';mqShelf.query='';render();
}
function mqTools(){
  return `<div class="mq-find"><input type="search" aria-label="제목, 학년, 과목 검색" placeholder="제목, 학년, 과목 검색" value="${escapeHtml(mqShelf.query)}" oninput="mqSearch(this.value)">
   <select aria-label="정렬 기준" onchange="mqShelf.sort=this.value;mqSearch(mqShelf.query)"><option value="recent">최근 수정순</option><option value="title" ${mqShelf.sort==='title'?'selected':''}>이름순</option></select></div>`;
}
function mqSearch(query){
  mqShelf.query=query;
  const area=document.getElementById('shelf-list');
  if(area)area.innerHTML=MnDrive.results();
}
function mqTime(s){
  if(!s)return 0;
  const m=s.match(/^(\d{4})\.\s*(\d+)\.\s*(\d+)\./);
  return m?new Date(+m[1],+m[2]-1,+m[3]).getTime():Date.parse(s)||0;
}
function mqList(rows,cloud,busy,connected){
  const h=escapeHtml,L=mqLabel,off=busy?'disabled':'';
  const normal=s=>s.normalize('NFC').toLowerCase().replace(/\s/g,'');
  const words=mqShelf.query.trim().split(/\s+/).map(normal);
  const found=rows.filter(q=>{
    const text=normal([q.title,q.grade,...(q.categories||[])].join(' '));
    return words.every(w=>text.includes(w));
  }).sort((a,b)=>mqShelf.sort==='title'?a.title.localeCompare(b.title,'ko',{numeric:true}):mqTime(b.time)-mqTime(a.time));
  if(!found.length)return `<p class="mq-empty">${rows.length?'일치하는 퀴즈가 없어요. 다른 검색어를 입력하세요.':'아직 저장된 퀴즈가 없어요.'}</p>`;
  return `<div class="md-list">${found.map(q=>{
    const date=mqTime(q.time),id=q.id;
    const onEdit=cloud?`MnDrive.open(${q.idx})`:`editExistingQuizInCreator('${id}')`;
    const onPlay=`openLesson('${id}',${cloud})`;
    const manage=cloud?'MnDrive.change':'mqLocalChange';
    return `<article class="md-row">
      <div><strong>${h(q.title)}</strong><p>${[q.isSample?'기본 예시':'',q.grade,(q.categories||[]).join(' · '),q.count+'문항',date?new Date(date).toLocaleString('ko-KR',{dateStyle:'medium',timeStyle:'short'}):''].filter(Boolean).map(h).join(' · ')}</p></div>
      <div class="md-actions">
        <button ${off} onclick="${onEdit}">${mqIcon('edit')}${L.edit}</button>
        <button ${off} class="mq-go" onclick="${onPlay}">${mqIcon('play')}${L.play}</button>

         ${!q.isSample?`<button ${off} onclick="${manage}('${id}')">${mqIcon('rename')}${L.rename}</button>`:''}
         ${!cloud?`${connected&&!q.isSample?`<button ${off} onclick="MnDrive.save('${id}')">${mqIcon('upload')}드라이브에 복사</button>`:''}
           <button onclick="exportSavedExcel('${id}')">${mqIcon('export')}엑셀로 받기</button><button onclick="backupLibrary('${id}')">${mqIcon('export')}무브앤퀴즈 파일 받기</button>`:''}
         ${!q.isSample?`<button ${off} class="mq-remove" onclick="${manage}('${id}',true)">${mqIcon('trash')}${L.trash}</button>`:''}
      </div></article>`;
  }).join('')}</div>`;
}
function mqLocation(where,active,off='',count=null){
 const drive=where==='drive',key=count===null?'editor':'shelf',id=key+'-tip-'+where;
 const msg=drive?'내 Google 드라이브에 저장해요. 다른 기기에서도 같은 계정으로 열 수 있어요.':'이 기기의 현재 브라우저에만 저장해요. 브라우저 데이터를 지우면 사라질 수 있어요.';
 const name=drive?mqLabel.saveDrive:mqLabel.device;
 const event=count===null?"MnDrive.choose('"+where+"')":"mqSwitch('"+where+"')";
 return `<div class="mq-place-choice"><button ${off} id="${count===null?'mq-place-':'mq-shelf-'}${where}" type="button" aria-pressed="${active}" aria-describedby="${id}" onclick="${event}">${mqIcon(where)}<span>${name}${count===null?'':' · '+count}${count===null?'<small>'+(drive?'다른 기기에서도 사용':'이 브라우저에서만 사용')+'</small>':''}</span></button>
  <span role="tooltip" id="${id}">${msg}</span></div>`;
}


function mqIcon(key){
  const paths={
    board:'M3 3h18v13H3zM12 16v5M7 21h10M8 11l4-4 4 4',
    spark:'M10 3C9 9 8 10 2 11c6 1 7 2 8 8 1-6 2-7 8-8-6-1-7-2-8-8ZM19 2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5',
    checkList:'M3 6l1.5 1.5L8 4M11 6h10M3 13l1.5 1.5L8 11m3 2h10M3 20l1.5 1.5L8 18m3 2h10',
    next:'M4 12h15m-6-6 6 6-6 6',
    drive:'M6 18a4.5 4.5 0 0 1-.5-9A6.8 6.8 0 0 1 18.8 10a4 4 0 0 1-.8 8ZM12 15V9m-2.5 2.5L12 9l2.5 2.5',
    local:'M4 4h16v12H4zM2 19h20',
    edit:'M13 6H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-8 M8 16l1-4 9-9a2.12 2.12 0 0 1 3 3l-9 9-4 1Z M16 5l3 3',
    play:'M6 4l13 8-13 8Z',
    rename:'M8 4h8M12 4v16M8 20h8M8 8H3v8h5M16 8h5v8h-5',
    trash:'M3 6h18M9 6V3h6v3M5 6l1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13M10 10v7M14 10v7',
    copy:'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM4 16H3V5a2 2 0 0 1 2-2h10v2M11 14.5h6M14 11.5v6',
    down:'M5 9l7 7 7-7',
    save:'M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 3v6h9V3M7 21v-8h10v8',
    export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5'
  };
  return `<svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="${key==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
}
function mqNewTitle(title,exists){
  const base=title.trim()+' 사본';
  let name=base;
  for(let n=2;exists(name);n++)name=base+' '+n;
  return name;
}
function mqAsk({kind,title,place,notice,exists=()=>false},apply){
  const d=document.getElementById('mq-action');
  if(d.open)return;
  const copy=kind==='copy',name=copy||kind==='rename',trash=kind==='trash';
  const heading=copy?mqLabel.copy:trash?mqLabel.trash:name?mqLabel.rename:mqLabel.saveDrive+'에 저장';
  const label=copy?'사본 저장':trash?'휴지통으로 이동':name?'이름 변경':'저장';
  d.innerHTML=`<form>
   <h2 id="mq-action-title">${mqIcon(kind)}${heading}</h2>
   <p class="mq-place">${escapeHtml(place)}</p>
   <p>${copy?'원본':name?'현재 제목':'퀴즈'} · <strong>${escapeHtml(title)}</strong></p>
   ${name?' <label for="mq-new-name">새 제목</label><input id="mq-new-name" autocomplete="off" aria-describedby="mq-action-error">':''}
   <p id="mq-action-notice">${escapeHtml(notice)}</p>
   <p id="mq-action-error" role="alert"></p>
   <div><button type="button">취소</button><button type="submit" class="${trash?'danger':''}">${label}</button></div>
  </form>`;
  const input=d.querySelector('input'),form=d.querySelector('form');
  // 닫힌 창에 계정 이름과 이전 작업의 콜백을 남기지 않는다.
  const close=()=>{d.oncancel=null;d.close();d.replaceChildren()};
  const stop=()=>{
    close();
    showToast(copy?'사본 저장을 취소했습니다.':trash?'휴지통으로 옮기지 않았습니다.':name?'이름 변경을 취소했습니다.':'저장을 취소했습니다.','info');
  };
  d.oncancel=e=>{e.preventDefault();stop()};
  form.querySelector('[type=button]').onclick=stop;
  const warning=d.querySelector('[role=alert]');
  if(input){
    input.value=copy?mqNewTitle(title,exists):title;
    input.oninput=()=>{warning.textContent='';input.removeAttribute('aria-invalid')};
  }
  form.onsubmit=e=>{
    e.preventDefault();
    if(!d.open||e.isComposing)return;
    const value=input?.value.trim();
    if(input){
      const msg=!value?'새 제목을 입력하세요.':value===title.trim()?'현재 제목과 다른 이름을 입력하세요.':exists(value)?'같은 제목이 있어요. 다른 이름을 입력하세요.':'';
      if(msg){warning.textContent=msg;input.setAttribute('aria-invalid','true');input.focus();return}
    }
    close();apply(value);
  };
  d.showModal();
  if(input){input.focus();input.select()}else form.querySelector('button').focus();
}

const mqBinKey='mnq_local_bin_v1';
function mqBin(){
  const raw=window.localStorage.getItem(mqBinKey);
  return raw?QuizStore.unpack(raw):[];
}
function mqBinView(){
  try{
    const items=mqBin();
    return items.length?`<details class="mq-tools"><summary>이 기기 휴지통 · ${items.length}개</summary>${items.map(q=>`<div class="md-row"><span>${escapeHtml(q.title)}</span><button onclick="mqRestoreOne('${q.id}')">복원</button></div>`).join('')}</details>`:'';
  }catch{return '<p>이 기기의 휴지통을 읽을 수 없어요. 원본은 그대로 두었습니다.</p>'}
}
function mqWriteBin(items){
  window.localStorage.setItem(mqBinKey,items.length?QuizStore.pack(items):'');
}
function mqRestoreOne(id){
  if(library.mode!=='ready'||MnDrive.isBusy())return;
  try{
    const bin=mqBin(),q=bin.find(x=>x.id===id);
    if(!q)return;
    const plan=QuizStore.merge(state.quizzes,[q]);
    if(plan.added)state.quizzes=library.commit(plan.items);
    mqWriteBin(bin.filter(x=>x!==q));mqSwitch('local');showToast('이 기기에서 다시 열 수 있어요.','success');
  }catch(e){showToast(writeError(e),'error')}
}
function mqLocalChange(id,trash=false){
  const q=state.quizzes.find(x=>x.id===id);
  if(q?.isSample||!q||MnDrive.isBusy()||library.mode!=='ready')return;
  const editing=state.creator.editingQuizId===id&&!MnDrive.original();
  if(editing&&mqDirtyEditor())return showToast('편집 중인 내용을 먼저 저장하세요.','warning');
  return mqAsk({kind:trash?'trash':'rename',title:q.title,place:'이 기기 · 현재 브라우저',
    exists:name=>state.quizzes.some(x=>x.id!==id&&x.title===name),
    notice:trash?'보관함 아래 이 기기 휴지통에서 복원할 수 있어요.':'문항은 그대로 두고 제목만 바꿉니다.'},name=>{
  if(MnDrive.isBusy()||!state.quizzes.includes(q))return showToast('목록을 다시 확인하세요.','warning');
  try{
    let rows,bin;
    if(trash){
      bin=mqBin();
      mqWriteBin([{...q,id:'removed_'+crypto.randomUUID()},...bin]);
      rows=state.quizzes.filter(x=>x!==q);
      if(!rows.length)rows=SAMPLE_QUIZZES;
    }else rows=state.quizzes.map(x=>x===q?{...q,title:name,updatedAt:new Date().toISOString()}:x);
    try{state.quizzes=library.commit(rows)}catch(e){if(bin)mqWriteBin(bin);throw e}
    if(trash&&state.selectedQuizId===id)state.selectedQuizId=state.quizzes[0].id;
    if(editing){if(trash)mqClearDraft();else state.creator.title=name}
    mqSwitch('local');showToast(trash?'이 기기 휴지통으로 옮겼습니다.':'이름을 변경했습니다.','success');
  }catch(e){showToast(writeError(e),'error')}
  });
}
function mqSetTags(q={}){
  state.creator.gradeText=q.grade||'';
  state.creator.subjectText=(q.categories||[]).join(', ');
}
function mqClearDraft(){
  Object.assign(state.creator,{editingQuizId:null,title:'',draftQuestions:[]});mqSetTags();
}
function mqScrollEdit(){
  setTimeout(()=>document.getElementById('draft-questions-section')?.scrollIntoView({block:'start'}),50);
}
function mqSignature(q){
  return JSON.stringify([q.title,q.grade,q.categories,q.questions.map(x=>[x.stage||'main',x.type,x.question,x.options,x.answerIndex,x.explanation||''])]);
}
function mqDirtyEditor(){
  const c=state.creator,link=MnDrive.original(),q=state.quizzes.find(x=>x.id===c.editingQuizId);
  if(!c.draftQuestions.length)return !!(link||q);
  const baseline=link?.signature||(!q?.isSample&&q?mqSignature(q):'');
  return !baseline||baseline!==mqSignature(draftRecord(false));
}
let mqEditTimer;
function mqChanged(){
  clearTimeout(mqEditTimer);
  mqEditTimer=setTimeout(mqUpdateStatus,150);
}
function mqUpdateStatus(){
  const el=document.getElementById('edit-status');
  if(el)el.textContent=MnDrive.status();
}
function draftRecord(clone=true){
  const c=state.creator,original=MnDrive.original()||state.quizzes.find(q=>q.id===c.editingQuizId);
  return {id:original?.id||'quiz_'+Date.now()+'_'+Math.random().toString(36).slice(2),
    title:c.title.trim()||'새 맞춤 퀴즈',grade:(c.gradeText??original?.grade??'').trim()||(original?.grade===''?'':'전학년'),
    categories:[...new Set((c.subjectText??(original?.categories||[]).join(',')).split(',').map(s=>s.trim()).filter(Boolean))],
    updatedAt:new Date().toISOString(),questions:clone?JSON.parse(JSON.stringify(c.draftQuestions)):c.draftQuestions};
}
function saveDraftQuizToLibrary(fileOnly=false,copy=false){
  const c=state.creator;
  if(MnDrive.isBusy()&&!fileOnly)return;
  if(!c.draftQuestions.length)return showToast('저장할 문제가 없습니다.','warning');
  try {
    if(!fileOnly&&mqDraftRows().some(row=>mqInspect(row).errors.length||!row.cells[2].trim())){
      mqCheckDraft();return showToast('문항을 확인하고 편집기에 반영한 뒤 저장하세요.','warning');
    }
    const record=draftRecord();
    if(fileOnly)return downloadQuizFile(QuizStore.pack([record]),'draft',record.title);
    if(library.mode==='unavailable')throw Error('이 기기에 저장할 수 없어요. ‘파일로 다운로드’를 이용하세요.');
    const current=state.quizzes.find(x=>x.id===record.id);
    if(copy||MnDrive.original()){
      return mqAsk({kind:'copy',title:record.title,place:'이 기기 · 현재 브라우저',
        exists:name=>state.quizzes.some(x=>x.title===name),
        notice:'원본은 그대로 남아요. 이 브라우저를 함께 쓰는 다른 사람도 사본을 볼 수 있어요.'},name=>{
          record.title=name;
          commitLocal(record,true,current);
        });
    }
    return commitLocal(record,false,current);
  }catch(err){localWriteError(err)}
}
function commitLocal(record,copy,current){
  try{
    if(copy||current?.isSample||MnDrive.original())record.id='copy_'+crypto.randomUUID();
    if(state.quizzes.some(x=>!x.isSample&&mqSignature(x)===mqSignature(record)))return showToast('같은 내용이 이미 저장되어 있습니다.','info');
    const next=state.quizzes.slice();
    const i=next.findIndex(q=>q.id===record.id);
    if(i>=0)next[i]=record;else next.unshift(record);
    state.quizzes=library.commit(next);
    state.selectedQuizId=record.id;
    mqShelf.tab='local';mqShelf.query='';
    mqClearDraft();navigate('library');
    showToast(copy?'이 기기에 「'+record.title+'」 사본을 저장했습니다.':'이 기기에 「'+record.title+'」을 저장했습니다.','success');
  }catch(err){localWriteError(err)}
}
function localWriteError(err){
    const msg='저장 실패 · '+writeError(err),el=document.getElementById('edit-status');
    if(el)el.textContent=msg;
    showToast(msg,'error');
}
