const MnDrive=(()=>{
 const origin='https://midascbg.github.io';
 const embedded=document.querySelector('meta[name="mnq-google-client"]')?.content?.trim()||'';
 const client=location.origin===origin&&location.pathname.startsWith('/MnQ/')&&/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(embedded)?embedded:'';
 let loading=false,session=null,roots=[],files=[],epoch=0,timer,busy='',note='',error=false;
 let binding=null,playing=null,returnToDraft=false;
 const esc=escapeHtml;
 const gis=()=>window.google?.accounts?.oauth2;
 const original=()=>binding&&state.creator.editingQuizId===binding.id?binding:null;
 function paint(){
   badge();
   if(state.route==='library')render();
   else if(state.route==='creator'){
     const host=document.getElementById('drive-editor');
     if(host)host.outerHTML=editor();
   }
 }
 function tell(msg,bad=false){
   note=msg;error=bad;
   if(msg&&(state.route==='creator'||state.route==='library'&&/사본|이름을 변경|휴지통으로 옮겼/.test(msg)))showToast(msg,bad?'warning':'success');
   paint();
 }
 function init(){
   if(isStudentDisplayMode||!client||loading||gis())return;
   loading=true;
   const lib=document.createElement('script');
   lib.async=true;lib.referrerPolicy='no-referrer-when-downgrade';lib.src='https://accounts.google.com/gsi/client';
   lib.onload=()=>{loading=false;if(!gis())return lib.onerror();note='';error=false;paint()};
   lib.onerror=()=>{loading=false;tell('Google 로그인 화면을 불러오지 못했습니다. 인터넷 연결과 차단 설정을 확인하세요.',true)};
   document.head.appendChild(lib);
 }
 function reset(){
   copies.clear();indexCache.clear();mqShelf.tab='local';mqShelf.query='';
   ++epoch;clearTimeout(timer);session=null;roots=[];files=[];busy='';
 }
 function disconnect(){
   if(session&&/저장|이름 변경|휴지통/.test(busy))return;
   if(original()){
     if(!window.confirm('Drive에서 연 편집 초안도 이 창에서 닫습니다. 저장하지 않은 수정은 사라집니다. 연결을 종료할까요?'))return;
     mqClearDraft();
   }
   binding=null;returnToDraft=false;
   reset();tell('이 창의 Drive 연결을 종료했습니다. 공용 PC에서는 Google 계정에서도 로그아웃하세요.');
 }
 function fail(e){
   const saving=busy.includes('저장');
   if(e?.code===401||!session)reset();
   tell((saving?'저장 실패 · ':'')+(e?.drive?e.message:'요청을 마치지 못했습니다. 연결 상태와 퀴즈 형식을 확인하세요.'),true);
 }
 async function task(label,fn){
   if(busy||!session)return;
   const v=epoch;
   busy=label;note='';error=false;paint();
   try{await fn(session.api,()=>v===epoch)}
   catch(e){if(v===epoch)fail(e)}
   finally{if(v===epoch){busy='';paint()}}
 }
 async function load(api,current){
   const folders=await api.folders();
   if(!current())return;
   const rows=await api.list(folders);
   if(!current())return;
   roots=folders;files=rows;
   for(const [signature,id] of copies){
     const prev=indexCache.get(id),next=rows.find(f=>f.id===id);
     if(!next||next.modifiedTime!==prev?.modified)copies.delete(signature);
   }
   note='';error=false;
 }
 function refresh(){return task('목록을 확인하는 중…',async(api,current)=>{
   const first=!roots.length;
   await load(api,current);if(first&&current())mqShelf.tab='drive';
 })}
 function login(){
   if(isStudentDisplayMode||session||busy||!client)return;
   if(!gis()){if(!loading){note='';error=false;init();paint()}return}
   const v=++epoch;
   busy='Google 계정 선택 대기 중…';note='';paint();
   function reject(msg){if(v===epoch){reset();tell(msg,true)}}
   async function accept(res){
     if(v!==epoch||session)return;
     if(res?.error==='access_denied')return reject('Google 연결이 허용되지 않았습니다. 계정과 파일 접근 권한을 확인해 주세요.');
     if(['origin_mismatch','redirect_uri_mismatch','invalid_client','unauthorized_client'].includes(res?.error))
       return reject('Google 로그인 설정을 확인하세요. 웹 클라이언트의 승인된 JavaScript 원본은 '+origin+' 입니다.');
     if(!res?.access_token||res.error||!String(res.scope||'').split(/\s+/).includes(MQ_DRIVE_SCOPE))
       return reject('연결을 완료하지 못했습니다. 계정 선택과 앱에서 만든 파일의 접근 동의를 확인하세요.');
     const duration=Number(res.expires_in);
     if(!Number.isFinite(duration)||duration<30)return reject('인증 유효 시간을 확인하지 못했습니다. 다시 연결하세요.');
     const until=Date.now()+1000*(duration-15);
     const current=()=>epoch===v&&Date.now()<until;
     const api=mqDriveApi(res.access_token,current);
     timer=setTimeout(()=>reject('연결 시간이 지났습니다. 편집 중인 문항은 이 창에 남아 있습니다. 같은 계정으로 다시 연결하세요.'),until-Date.now());
     busy='내 드라이브 확인 중…';paint();
     try{
       const who=await api.identify();
       if(!current())return;
       if(original()&&binding.owner!==who.owner)return reject('다른 계정의 초안이 열려 있습니다. 이전 계정으로 연결하거나 초안을 먼저 닫으세요.');
       session={api,...who};
       await load(api,current);
       if(current()){mqShelf.tab='drive';mqShelf.query='';if(returnToDraft&&state.creator.draftQuestions.length){returnToDraft=false;mkOpenEditor();mqScrollEdit()}}
     }catch(e){if(v===epoch)fail(e)}
     finally{if(v===epoch){busy='';paint()}}
   }
   try{
     gis().initTokenClient({client_id:client,scope:MQ_DRIVE_SCOPE,include_granted_scopes:false,prompt:'select_account',
       callback:accept,error_callback:e=>reject(e?.type==='popup_closed'?'계정 선택을 취소했습니다.':'Google 로그인 팝업을 열 수 없습니다. 팝업 허용 후 다시 연결하세요.')}).requestAccessToken();
   }catch{reject('Google 로그인 설정과 현재 사이트 주소를 확인하세요.')}
 }
 // 편집 중인 파일, 같은 창의 복사 이력 및 검색 정보는 계정 연결이 끝나면 버린다.
 const copies=new Map(),indexCache=new Map();
 const connected=()=>!!session&&roots.length>0;
 function title(f){return f.appProperties.title||f.name.replace(/ · [\d -]+ UTC\.json$/,'').replace(/\.json$/i,'')}
 function details(f){
   try{
     const [grade,tags]=JSON.parse(f.appProperties.tags);
     if(typeof grade==='string'&&Array.isArray(tags))return {grade,categories:tags};
   }catch{}
   const cache=indexCache.get(f.id);
   if(cache&&cache.modified===f.modifiedTime)return cache;
   return null;
 }
 function remember(f,q){
   indexCache.set(f.id,{modified:f.modifiedTime,grade:q.grade,categories:q.categories});
 }
 function indexOld(){
   return task('이전 퀴즈의 학년과 과목 확인 중…',async(api,current)=>{
     let count=0,failed=0;
     for(const f of files.filter(x=>!details(x))){
       if(!current())return;
       try{
         const q=await api.download(f);
         if(!current())return;
         remember(f,q);count++;
       }catch(e){if(e.code||!current())throw e;failed++}
     }
     tell('학년과 과목을 확인했습니다. '+count+'개 확인'+(failed?' · '+failed+'개는 열 수 없습니다.':''),!!failed);
   });
 }
 function replaceFile(f,q){
   files=[f,...files.filter(x=>x.id!==f.id)];remember(f,q);
 }
 function save(id,asCopy=false){
   if(busy||isStudentDisplayMode)return;
   if(!connected()){
     returnToDraft=!id;
     navigate('library');return;
   }
   if(!id&&original()&&binding.owner!==session.owner)return tell('초안을 연 계정으로 다시 연결하세요.',true);
   if(!id&&!state.creator.draftQuestions.length)return showToast('저장할 문항이 없습니다.','warning');
   if(!id&&mqDraftRows().some(row=>mqInspect(row).errors.length||!row.cells[2].trim())){
     mqCheckDraft();return showToast('문항 형식 점검 후 편집기에 반영하고 저장하세요.','warning');
   }
   let q=id?state.quizzes.find(q=>q.id===id):draftRecord();
   if(!q||q.isSample)return;
   const link=id?null:original();
   if(asCopy){
     return upload(q,null,!id,true);
   }else if(link){
     q.id=link.recordId;
     if(mqSignature(q)===link.signature)return tell('변경 사항이 없습니다. 이미 저장된 퀴즈입니다.');
   }
   const existing=link?.file;
   if(!existing&&copies.has(mqSignature(q)))return tell('이미 같은 퀴즈를 저장했습니다. 보관함에서 확인하세요.');
   return upload(q,existing,!id);
 }
 function upload(q,existing=null,fromEditor=false,copy=false){
   const owner=session;
   const action=existing?'기존 파일에 변경 사항을 저장합니다.':copy?'원본을 유지하고 새 사본을 만듭니다.':'새 파일로 저장합니다. 이 기기와 자동으로 동기화되지 않습니다.';
   return mqAsk({kind:copy?'copy':'save',title:q.title,place:owner.email+' · 내 드라이브 / 무브앤퀴즈',
     exists:name=>files.some(f=>title(f)===name),
     notice:q.questions.length+'문항 · '+action+' 정답과 해설도 포함돼요. 학생 개인정보가 없는지 확인하세요.'},name=>{
     if(owner!==session||!connected()||busy)return tell('계정 연결을 확인한 뒤 다시 저장하세요.',true);
     const record=copy?{...q,id:'copy_'+crypto.randomUUID(),title:name}:q;
     if(copy&&copies.has(mqSignature(record)))return tell('같은 사본이 이미 저장돼 있어요. 보관함을 확인하세요.',true);
     return writeQuiz(record,existing,fromEditor,copy);
   });
 }
 function writeQuiz(q,existing,fromEditor,copy){
   const c=state.creator,editing=c.editingQuizId,draft=c.draftQuestions,before=c.title;
   return task(copy?'사본 저장 중…':'퀴즈 저장 중…',async(api,current)=>{
     const file=await api.write(existing?.folder||roots[0].id,q,existing);
     if(!current())return;
     if(copy&&files.some(row=>row.id===file.id))throw mqDriveProblem('새 사본을 확인하지 못했습니다. 보관함을 새로고침해 주세요.');
     replaceFile(file,q);
     for(const [key,id] of copies)if(id===file.id)copies.delete(key);
     copies.set(mqSignature(q),file.id);
     if(fromEditor&&c.editingQuizId===editing&&draft===c.draftQuestions){
       bind(file,q);binding.savedAs=copy?q.title:null;
       c.editingQuizId=binding.id;
       if(c.title===before){
         c.title=q.title;
         const input=document.getElementById('draft-title');
         if(input)input.value=q.title;
       }
     }
     mqShelf.tab='drive';mqShelf.query='';
     tell(copy?'내 드라이브에 「'+q.title+'」 사본을 저장했습니다.':existing?'기존 퀴즈에 저장했습니다.':'내 드라이브에 새 퀴즈를 저장했습니다.');
   });
 }
 function bind(file,q){
   binding={owner:session.owner,id:'drive_'+crypto.randomUUID(),file,recordId:q.id,categories:q.categories,grade:q.grade,signature:mqSignature(q)};
 }
 function change(id,trash=false){
   const f=files.find(x=>x.id===id);
   if(!f||busy||!connected()||state.route!=='library'||isStudentDisplayMode)return;
   if(original()?.file.id===id&&(mqDirtyEditor()||original().file.version!==f.version||original().file.modifiedTime!==f.modifiedTime))return tell('편집 중인 퀴즈와 목록이 달라요. 변경 사항을 새 퀴즈로 저장하거나 새로고침 후 다시 열어 주세요.',true);
   const owner=session;
   return mqAsk({kind:trash?'trash':'rename',title:title(f),place:owner.email+' · 내 드라이브 / 무브앤퀴즈',
     exists:name=>files.some(x=>x.id!==id&&title(x)===name),
     notice:trash?'Google 드라이브 휴지통에서 복원할 수 있어요.':'퀴즈 파일과 보관함의 제목이 함께 바뀝니다.'},name=>{
   if(owner!==session||busy||!files.includes(f))return tell('계정과 목록을 다시 확인하세요.',true);
   return task(trash?'휴지통으로 이동 중…':'이름 변경 중…',async(api,current)=>{
     if(trash){
       await api.trash(f);
       if(!current())return;
       files=files.filter(x=>x.id!==id);indexCache.delete(id);
       if(original()?.file.id===id){if(!mqDirtyEditor())mqClearDraft();else state.creator.editingQuizId=null;binding=null}
     }else{
       const q=await api.download(f);
       if(!current())return;
       q.title=name;q.updatedAt=new Date().toISOString();
       const updated=await api.write(f.folder,q,f);
       if(!current())return;
       replaceFile(updated,q);
       if(original()?.file.id===id){
         if(!mqDirtyEditor())state.creator.title=name;
         Object.assign(binding,{file:updated,savedAs:null,signature:mqSignature(q)});
       }
       mqShelf.query='';
     }
     for(const [key,value] of copies)if(value===id)copies.delete(key);
     tell(trash?'Google 드라이브 휴지통으로 옮겼습니다.':'이름을 변경했습니다.');
   });
   });
 }
 function endPlay(){
   if(playing){Object.assign(state,playing);playing=null}
 }
 function choices(){return connected()?files.map(f=>({id:f.id,title:title(f),count:f.appProperties.count})):[]}
 function open(index,play=false,enrolled=0){
   const item=files[index];
   if(!item||busy||!session||state.route!=='library')return;
   if(play)unlockGameAudio();
   return task('퀴즈를 여는 중…',async(api,current)=>{
     const q=await api.download(item);
     if(!current()||state.route!=='library')return;
     remember(item,q);
     if(play){
       playing={quizzes:state.quizzes,selectedQuizId:state.selectedQuizId};state.quizzes=[q];
       try{startGameSession(q.id,enrolled)}finally{if(state.route!=='play')endPlay()}
     }else{
       if(!replaceDraftOK())return;
       bind(item,q);mqSetTags(q);
       Object.assign(state.creator,{editingQuizId:binding.id,title:q.title,draftQuestions:q.questions,mainMode:'manual'});
       returnToDraft=false;mkOpenEditor();
       mqScrollEdit();
     }
   });
 }
 function results(){
   const cloud=mqShelf.tab==='drive';
   const rows=cloud?files.map((f,i)=>({id:f.id,title:title(f),time:f.modifiedTime,count:f.appProperties.count,...details(f),idx:i})):state.quizzes.map(q=>({...q,time:q.updatedAt,count:q.questions.length}));
   return mqList(rows,cloud,!!busy,connected());
 }
 function panel(){
   if(isStudentDisplayMode)return '';
   const off=busy?'disabled':'',cloud=mqShelf.tab==='drive';
   return `<section class="md-card" aria-label="내 Google 드라이브">
   <div class="md-row"><div><h3>내 Google 드라이브</h3>
   <p>${session?esc(session.email)+' · 저장한 퀴즈 '+files.length+'개':'같은 Google 계정으로 학교와 집에서 퀴즈를 열 수 있어요.'}</p></div>
   <div class="md-actions">
   <button class="mq-link" onclick="MnGuide.open('drive')" aria-haspopup="dialog">저장·연결 사용법</button>
   ${session?`${roots.map((root,i)=>`<a href="https://drive.google.com/drive/folders/${root.id}" target="_blank" rel="noopener noreferrer">폴더 열기${roots.length>1?' '+(i+1):''} ↗</a>`).join('')}<button ${off} onclick="MnDrive.refresh()">새로고침</button>`:client&&!busy?`<button class="md-primary" ${loading?'disabled':''} onclick="MnDrive.login()">${loading?'준비 중…':gis()?mqLabel.connect:'로그인 준비 다시 하기'}</button>`:''}
   ${session||busy||original()?`<button ${session&&/저장|이름 변경|휴지통/.test(busy)?'disabled':''} onclick="MnDrive.disconnect()">${session?'연결 종료':busy?'연결 취소':'이전 초안 닫기'}</button>`:''}
   </div></div>
   ${!client?'<p class="md-error">드라이브 연결은 무브앤퀴즈 공식 사이트에서 사용할 수 있어요.</p>':''}
   ${!session?'<p>처음 연결하면 내 드라이브에 비공개 ‘무브앤퀴즈’ 폴더가 생겨요. 카메라 영상과 수업 기록은 저장하지 않아요.</p>':'<p>공용 기기에서는 사용 후 연결을 종료하고 Google 계정에서도 로그아웃하세요.</p>'}
   <div role="status" class="${error?'md-error':''}">${esc(busy||note)}</div>
   ${returnToDraft&&state.creator.draftQuestions.length?`<button onclick="mkOpenEditor();mqScrollEdit()">작성 중인 퀴즈로 돌아가기</button>`:''}
   </section>
   <div class="shelf"><div class="mq-locations" role="group" aria-label="저장 위치">
   ${connected()?mqLocation('drive',cloud,off,files.length):''}
   ${mqLocation('local',!cloud,off,state.quizzes.length)}</div>
   <p class="shelf-hint">${cloud?'내 드라이브 › 무브앤퀴즈':'이 기기의 같은 브라우저에서만 보여요. 공용 기기에서는 다른 사람이 볼 수 있어요.'}</p>
   ${cloud&&files.some(f=>!details(f))?`<button class="mq-link" ${off} onclick="MnDrive.indexOld()">이전 퀴즈의 학년·과목도 검색에 포함하기</button>`:''}
   ${mqTools()}<div id="shelf-list">${results()}</div>
   ${!cloud?libraryTools():''}</div>`;
 }
 let choice=null;
 function destination(){
   const c=state.creator,drive=!!original();
   const local=!drive&&state.quizzes.some(q=>q.id===c.editingQuizId&&!q.isSample);
   const source=drive?'drive':local?'local':'';
   const selected=choice?.draft===c.draftQuestions&&choice.id===c.editingQuizId?choice.where:source||(connected()?'drive':'local');
   return {source,selected};
 }
 function choose(where){
   if(busy)return;
   const c=state.creator;
   choice={draft:c.draftQuestions,id:c.editingQuizId,where};
   const root=document.getElementById('drive-editor');
   if(root){
     root.outerHTML=editor();
     document.getElementById('mq-place-'+where)?.focus({preventScroll:true});
   }
 }
 function editor(){
   const {source,selected}=destination(),cloud=selected==='drive',off=busy?'disabled':'';
   const cross=source&&selected!==source,signIn=cloud&&!connected();
   const save=cloud?'MnDrive.save()':cross?'saveDraftQuizToLibrary(false,true)':'saveDraftQuizToLibrary(false)';
   const copy=cloud?'MnDrive.save(null,true)':'saveDraftQuizToLibrary(false,true)';
   const action=signIn?(source==='drive'?'다시 연결':mqLabel.connect):cross?(cloud?'드라이브에 복사':'이 기기에 복사'):source?mqLabel.update:mqLabel.first;
   const helper=signIn?'같은 Google 계정으로 연결한 뒤 저장할 수 있어요.':cross?'원본을 남기고 복사해요. 이후 두 퀴즈는 따로 관리됩니다.':cloud?'내 드라이브 › 무브앤퀴즈 · '+session.email:'현재 브라우저에만 저장돼요. 공용 기기에서는 다른 사람도 볼 수 있어요.';
   return `<div id="drive-editor" class="edit-actions">
     <section class="mq-dest">
       <div class="mq-section-title"><h3>퀴즈 보관함에 저장</h3><span id="edit-status" role="status">${esc(status())}</span></div>
       <div class="mq-places" role="group" aria-label="저장 위치">
         ${mqLocation('drive',cloud,off)}${mqLocation('local',!cloud,off)}
       </div>
       <p class="mq-hint">${esc(helper)}</p>
       <div class="mq-write"><button class="md-save" aria-describedby="editor-tip-${selected}" ${off} onclick="${save}">${mqIcon(cross?'copy':'save')}${action}</button>
       ${!signIn&&source&&!cross?`<button ${off} onclick="${copy}">${mqIcon('copy')}${mqLabel.copy}</button>`:''}</div>
     </section>
     <section class="mq-download"><h3>파일로 다운로드</h3>
       <button id="mq-dl-quiz" onclick="saveDraftQuizToLibrary(true)">${mqIcon('export')}<span>${mqLabel.quizFile}<small>다른 선생님과 공유하거나 그대로 다시 열기</small></span></button>
       <button id="mq-dl-excel" onclick="exportQuestionsToExcel(state.creator.title,state.creator.draftQuestions)">${mqIcon('export')}<span>${mqLabel.excelFile}<small>엑셀에서 문항을 여러 개 수정하기</small></span></button>
     </section>
   </div>`;
 }

 function status(){
   if(busy)return busy;
   if(error&&note&&(original()||note.includes('저장 실패')))return note;
   if(original()&&!connected())return '드라이브 연결이 끊겼어요. 같은 계정으로 다시 연결하세요.';
   if(mqDirtyEditor())return '저장하지 않은 변경 사항';
   return original()?.savedAs?'사본 저장 완료 · '+binding.savedAs:'저장 완료';
 }
 function badge(){
   const el=document.getElementById('local-badge');
   if(el&&!isStudentDisplayMode){
     el.textContent=session?'드라이브 연결됨':'드라이브 연결';
     el.dataset.linked=String(!!session);
   }
 }
 return Object.freeze({init,panel,editor,choose,login,open,save,disconnect,refresh,endPlay,original,choices,change,indexOld,badge,results,status,connected,isBusy:()=>!!busy});
})();

