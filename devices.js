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
 function ui(place){
   if(isStudentDisplayMode)return '';
   return `<div class="cam-pick cam-${place}" data-cams>
     <label for="cam-${place}">${place==='live'?'카메라 변경':'카메라 선택'}</label>
     <div class="cam-row">
      <select id="cam-${place}" onchange="MnCams.pick(this.value)"><option value="">기본 카메라</option></select>
      <button type="button" onclick="MnCams.refresh(this)" title="연결된 카메라 목록 새로고침">새로고침</button>
     </div>
     <small aria-live="polite"></small>
   </div>`;
 }
 function paint(msg=''){
   for(const box of document.querySelectorAll('[data-cams]')){
     if(box.closest('dialog:not([open])'))continue;
     const sel=box.querySelector('select'),btn=box.querySelector('button'),info=box.querySelector('small');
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
 return {ui,mount,pick,refresh,connected,waiting,options,list,sync,receive,
   snapshot:()=>({choice,revision}),clear:()=>{current='';remoteList=false}};
})();
