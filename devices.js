// Only the teacher chooses the camera. A separate board window owns the stream.
const MnCams=(()=>{
 const key='mnq.camera.v1', media=navigator.mediaDevices;
 let rows=[], scan=0, revision=0, choice='', current='', probe=false, remoteList=false;
 if(!isStudentDisplayMode)try{choice=localStorage.getItem(key)||''}catch{}
 const play=()=>state.route==='play', board=()=>play()&&hasStudentWindow();
 const step=()=>board()?studentStep:localStep;
 const waiting=()=>play()&&state.game.phase!=='finished'&&
   ['permission','loading','warming','denied','failed','stalled'].includes(step());
 const options=()=>({...(choice?{deviceId:{exact:choice}}:{facingMode:{ideal:'user'}}),width:{ideal:1280},height:{ideal:720}});
 // The default camera entry and each named camera have separate preferences.
 const mirrors=new Map();
 let fallback=DEFAULT_USER_PREFS.mirrorCamera;
 function loadMirrors(data){
   fallback=state.game.mirrorCamera;
   if(Array.isArray(data))for(const pair of data){
     if(Array.isArray(pair)&&typeof pair[0]==='string'&&typeof pair[1]==='boolean')mirrors.set(pair[0],pair[1]);
   }
   state.game.mirrorCamera=mirrors.get(choice)??fallback;
 }
 function resetMirrors(){
   mirrors.clear();fallback=DEFAULT_USER_PREFS.mirrorCamera;
   resetVotes();
 }
 function mirrorButton(){
   const on=state.game.mirrorCamera;
   return `<button type="button" class="cam-flip" role="switch" aria-label="좌우 반전" aria-checked="${on}" onclick="MnCams.flip()" title="움직인 방향과 화면이 반대라면 눌러 보세요">
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20" stroke-dasharray="2 3"/><path d="M8.5 5 2 19h6.5zM15.5 5 22 19h-6.5z"/></svg>
     좌우 반전 <span>${on?'켜짐':'꺼짐'}</span></button>`;
 }
 function showMirror(){
   for(const b of document.querySelectorAll('.cam-flip')){
     b.setAttribute('aria-checked',String(state.game.mirrorCamera));
     b.querySelector('span').textContent=state.game.mirrorCamera?'켜짐':'꺼짐';
   }
 }
 function changeMirror(value){
   state.game.mirrorCamera=value;
   // Discard positions and in-flight detections from the old orientation.
   resetVotes();showMirror();displayVotes();
 }
 function flip(){
   if(isStudentDisplayMode){sendStudentCommand('mirror');return}
   const g=state.game;
   if(play()&&g.phase==='answering')g.voteToken=++voteSerial;
   changeMirror(!g.mirrorCamera);
   mirrors.set(choice,g.mirrorCamera);
   saveUserGamePrefs();
   if(board())studentWindow.postMessage({type:'mq-mirror',value:g.mirrorCamera,token:g.voteToken,revision},location.origin);
 }
 function applyMirror(msg){
   if(!isStudentDisplayMode||!play()||msg.revision!==revision||typeof msg.value!=='boolean'||!Number.isSafeInteger(msg.token))return;
   state.game.voteToken=msg.token;
   changeMirror(msg.value);
 }
 function ui(place){
   if(isStudentDisplayMode)return '';
   return `<div class="cam-pick cam-${place}" data-cams>
     <div class="cam-heading"><label for="cam-${place}">${place==='live'?'카메라 변경':'카메라 선택'}</label>${place==='live'?'':mirrorButton()}</div>
     <div class="cam-row">
      <select id="cam-${place}" onchange="MnCams.pick(this.value)"><option value="">기본 카메라</option></select>
      <button type="button" onclick="MnCams.refresh(this)" title="연결된 카메라 목록 새로고침">새로고침</button>
     </div>
     <small aria-live="polite"></small>
     ${place==='preview'?'<p class="cam-hint">한쪽으로 움직여 보세요. 화면에서 반대로 움직이면 ‘좌우 반전’을 눌러 보세요.</p>':''}
   </div>`;
 }
 function paint(msg=''){
   for(const box of document.querySelectorAll('[data-cams]')){
     if(box.closest('dialog:not([open])'))continue;
     const sel=box.querySelector('select'),btn=box.querySelector('.cam-row button'),info=box.querySelector('small');
     const chosen=rows.find(x=>x.id===choice),actual=rows.find(x=>x.id===current);
     const unknown=!rows.length||!rows.some(x=>x.name);
     const def=!choice&&actual?.name?'기본 · '+actual.name:'기본 카메라';
     const items=[new Option(def,'')];
     if(choice&&!chosen)items.push(new Option(unknown?'지난번 선택한 카메라':'선택한 카메라 연결 안 됨',choice));
     rows.forEach((r,i)=>items.push(new Option(r.name||'카메라 '+(i+1),r.id)));
     sel.replaceChildren(...items);sel.value=choice;sel.title=sel.selectedOptions[0].text;
     const ask=unknown&&!play()&&!state.game.cameraActive;
     btn.textContent=probe?'확인 중…':ask?'목록 확인':'새로고침';
     btn.disabled=sel.disabled=probe;
     info.textContent=msg||(choice&&!chosen&&!unknown?'선택한 카메라가 없어요. 다른 카메라를 골라 주세요.':
       ask?'이름이 안 보이면 ‘목록 확인’을 눌러 카메라 사용을 허용하세요.':'');
     info.hidden=!info.textContent;
   }
 }
 async function list(){
   const id=++scan;
   if(!media?.enumerateDevices)return paint('이 브라우저에서 카메라 목록을 확인할 수 없어요.');
   try{
     const devices=await media.enumerateDevices();
     if(id!==scan)return;
     const found=devices.filter(d=>d.kind==='videoinput'&&d.deviceId).map(d=>({id:d.deviceId,name:d.label}));
     if(!board()||!remoteList)rows=found;
     if(isStudentDisplayMode&&play())window.opener?.postMessage({type:'mq-devices',rows,current,revision},location.origin);
     paint();
   }catch{if(id===scan)paint('카메라 권한을 확인한 뒤 다시 시도하세요.')}
 }
 function mount(){
   if(!document.querySelector('dialog[open] [data-cams],main [data-cams]'))return;
   paint();list();
 }
 async function refresh(btn){
   if(probe)return;
   if(board()){
     studentWindow.postMessage({type:'mq-scan'},location.origin);
     return;
   }
   if(play()||state.game.cameraActive||rows.some(r=>r.name)||localStep==='permission')return list();
   // Permissions may conceal device names. Only request a temporary stream on explicit click.
   let stream;
   probe=true;paint();
   const submit=btn.closest('form')?.querySelector('[type=submit]');
   if(submit)submit.disabled=true;
   try{
     stream=await media.getUserMedia({video:true,audio:false});
     if(btn.isConnected&&!btn.closest('dialog:not([open])'))await list();
   }catch{await list()}
   finally{
     stream?.getTracks().forEach(t=>t.stop());
     probe=false;
     if(submit)submit.disabled=false;
     if(stream)paint();
     else paint('카메라 연결과 사이트 권한을 확인해 주세요.');
   }
 }
 function connected(stream){
   const track=stream.getVideoTracks()[0];
   current=track?.getSettings?.().deviceId||choice;
   if(choice&&current===choice)try{localStorage.setItem(key,choice)}catch{}
   track?.addEventListener('ended',()=>{
     if(state.game.videoStream!==stream)return;
     stopGameCamera();current='';
     if(play()){cameraDenied=true;reportCamera('denied')}
     else if(state.route==='settings'){render();initSettingsCameraPreview()}
     showToast('카메라 연결이 끊겼어요. 연결을 확인하거나 다른 카메라를 골라 주세요.','warning');
     list();
   },{once:true});
   list();
 }
 function pick(value){
   if(value&&!rows.some(r=>r.id===value))return;
   choice=value;current='';revision++;
   state.game.mirrorCamera=mirrors.get(choice)??fallback;showMirror();
   if(!value)try{localStorage.removeItem(key)}catch{}
   paint();
   if(play()){
     const g=state.game;
     stopGameCamera();cameraDenied=false;
     g.voteToken=++voteSerial;
     if(board()){studentStep='permission';broadcastLiveSyncState();displayVotes()}
     else connectGameCamera(document.getElementById('game-video'));
   }else if(state.route==='settings'&&(state.game.cameraActive||localStep==='permission')){
     stopGameCamera();render();initSettingsCameraPreview();toggleSettingsPreviewCamera();
   }
 }
 function sync(data){
   if(!isStudentDisplayMode||!data)return;
   if(data.revision!==revision||data.choice!==choice){
     stopGameCamera();cameraDenied=false;choice=data.choice;revision=data.revision;current='';
   }
 }
 function receive(msg){
   if(!board()||msg.revision!==revision||!Array.isArray(msg.rows))return;
   remoteList=true;current=msg.current;rows=msg.rows;paint();
 }
 media?.addEventListener?.('devicechange',()=>{if(play()||document.querySelector('dialog[open] [data-cams],main [data-cams]'))list()});
 return {ui,mirrorButton,flip,applyMirror,loadMirrors,resetMirrors,mirrorPrefs:()=>({mirrorCamera:fallback,cameraMirrors:[...mirrors]}),mount,pick,refresh,connected,waiting,options,list,sync,receive,
   snapshot:()=>({choice,revision}),clear:()=>{current='';remoteList=false}};
})();
