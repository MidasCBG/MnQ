// 한 문항의 구역과 임시 번호만 사용한다.
let voteSerial=0, visionStatus='', visionMode='', visionTask=null;
let voteFrames=[], lastVideo=null, lastStamp=-1, lastHeadsAt=-Infinity, sampleGeneration=0;
const voteClock=()=>performance.timeOrigin+performance.now();
function resetVotes(){
  roomReading=null;clearTimeout(roomExpiry);
  sampleGeneration++;forgetBodies();resetMarkers();clearCandidates();clearPositions();
  lastVideo=null;lastStamp=-1;voteFrames=[];lastHeadsAt=-Infinity;
  state.game.detectedHeads=[];
}
function startVoteWindow(){
  resetVotes();state.game.voteToken=++voteSerial;state.game.roundResult=null;
}
function voteActive(){
  const g=state.game;
  return state.route==='play'&&g.phase==='answering'&&!g.paused&&!!g.voteToken;
}
function zoneCount(){
  const quiz=state.quizzes.find(q=>q.id===state.selectedQuizId)||state.quizzes[0];
  return getActivePlayableQuestions(quiz)?.[state.game.questionIndex]?.options?.length;
}
function voteFrame(heads,count,at){
  const counts=Array(count).fill(0);
  let boundary=0,outside=0;
  for(const p of heads){
    evaluateParticipantZone(p,count);
    if(p.status==='selected')counts[p.choiceIndex]++;
    else if(p.status==='boundary')boundary++;
    else outside++;
  }
  const frame={at,counts,boundary,outside};
  return state.game.survival?trackingFrame(heads,frame):frame;
}
function freshFrame(f,now){
  return Number.isFinite(f?.at)&&now-f.at>=-5&&now-f.at<=FRAME_AGE_MS;
}
function recordVote(f,remote=false,now=voteClock()){
  if(!voteActive()||remote!==!!hasStudentWindow()||!freshFrame(f,now))return;
  const n=zoneCount();
  if(![2,4].includes(n)||!Array.isArray(f.counts)||f.counts.length!==n)return;
  const values=[...f.counts,f.boundary,f.outside];
  if(!values.every(v=>Number.isInteger(v)&&v>=0&&v<=100)||values.reduce((s,v)=>s+v,0)>100)return;
  if(state.game.survival&&!validPositions(f))return;
  const prev=voteFrames.at(-1);
  if(prev&&f.at<=prev.at)return;
  if(prev&&f.at-prev.at>350)voteFrames=[];
  voteFrames.push({...(state.game.survival?{picks:f.picks?.slice()??null,group:f.group}:{}),at:f.at,counts:[...f.counts],boundary:f.boundary,outside:f.outside});
  voteFrames=voteFrames.slice(-3);
  if(isStudentDisplayMode)window.opener?.postMessage({type:'mq-counts',token:state.game.voteToken,frame:f},location.origin);
  displayVotes();
}
function readVotes(now=voteClock()){
  const last=voteFrames.at(-1);
  if(!freshFrame(last,now))return {reason:'최근 감지 없음'};
  if(!hasStudentWindow()&&bodyMode.reason)return {reason:bodyMode.reason};
  if(!last.counts.some(Boolean)&&!last.boundary&&!last.outside)return {reason:'감지된 사람 없음'};
  if(state.game.survival){
    const reason=choiceStatus(last,state.game.survival.expected);
    if(reason)return {reason};
  }
  const signature=r=>JSON.stringify([r.counts,r.boundary,r.outside,r.group,r.picks]);
  if(voteFrames.length!==3||last.at-voteFrames[0].at<190||!voteFrames.every(r=>signature(r)===signature(last)))
    return {reason:'이동 중이거나 감지 불안정'};
  return {...(state.game.survival?{picks:last.picks.slice()}:{}),counts:[...last.counts],boundary:last.boundary,outside:last.outside};
}
function lockVotes(q){
  const g=state.game;
  const result=g.paused?{reason:'일시정지 중'}:readVotes();
  if(!result.counts||result.counts.length!==q.options.length||!Number.isInteger(result.counts[q.answerIndex]))
    return {reason:result.reason||'문제 확인 필요'};
  const correct=result.counts[q.answerIndex];
  return {...result,correct,wrong:result.counts.reduce((a,b)=>a+b,0)-correct};
}
// 표시 전용 인원 정보. 자동 판정은 검증된 구역별 투표 기록만 사용한다.
const roomHints={
 ok:'',space:'서로 조금 떨어져 주세요.',line:'경계선에서 한 걸음 더 이동해 주세요.',
 check:'인원을 확인해 주세요.',light:'기본 인식 중 · 인원을 확인해 주세요.',wait:'인식 중'
};
let roomReading=null,roomExpiry=null;
function updatePeople(n,hint,at=voteClock()){
  const g=state.game,token=g.voteToken;
  const changed=!roomReading||roomReading.token!==token||roomReading.n!==n||roomReading.hint!==hint;
  const publish=changed||at-roomReading.sent>=250;
  roomReading={n,hint,token,at,sent:publish?at:roomReading.sent};
  if(isStudentDisplayMode&&state.route==='play'&&publish)
    window.opener?.postMessage({type:'mq-people',token,n,hint,at},location.origin);
}
function receivePeople(msg){
  const g=state.game;
  if(state.route!=='play'||g.voteToken!==msg.token||
    !Number.isInteger(msg.n)||msg.n<0||msg.n>100||!Object.hasOwn(roomHints,msg.hint)||
    !freshFrame(msg,voteClock()))return;
  updatePeople(msg.n,msg.hint,msg.at);
  displayVotes();
  clearTimeout(roomExpiry);roomExpiry=setTimeout(displayVotes,800);
}
function countHint(heads,pending,invalid){
  const reason=bodyMode.reason;
  if(/경계/.test(reason))return 'line';
  if(/겹|연결|중복|앞뒤/.test(reason))return 'space';
  if(invalid||reason)return 'check';
  if(pending&&!heads.length)return 'wait';
  if(heads.some(p=>p.status==='boundary'))return 'line';
  if(bodyMode.status==='error')return 'light';
  if(state.game.survival&&heads.length!==state.game.survival.expected)return 'check';
  return 'ok';
}
function peopleLabel(){
  const r=roomReading;
  if(!r||r.token!==state.game.voteToken||voteClock()-r.at>BADGE_HOLD_MS||r.hint==='wait')return '인원 확인 중';
  const hint=roomHints[r.hint];
  return '현재 인식 '+r.n+'명'+(hint?' · '+hint:'');
}
function friendlyReason(reason){
  if(/경계/.test(reason))return roomHints.line;
  if(/겹|중복|연결|앞뒤/.test(reason))return roomHints.space;
  if(/지연|상체|얼굴|후보/.test(reason))return roomHints.check;
  return reason;
}

function voteText(){
  const g=state.game;
  if(state.route==='settings')return g.cameraActive?checkSummary():'';
  if(g.phase==='ready'||MnCams.waiting())return '카메라 준비 중 · 풀이 시간은 줄어들지 않아요';
  if(g.phase==='hold')return '정답 비공개 · 다시 제시 가능';
  if(g.phase==='revealed'&&g.roundResult){
    const r=g.roundResult;
    if(r.reason)return '판정 보류 · '+friendlyReason(r.reason)+' · 교사 판정';
    const zones=r.counts.map((v,i)=>(r.counts.length===2?['O','X'][i]:i+1+'번')+' '+v).join('  ');
    return '마감 기준  '+zones+'  |  정답 '+r.correct+'명 · 오답 '+r.wrong+'명 · 경계 '+r.boundary+'명 · 밖 '+r.outside+'명';
  }
  if(g.phase==='finished')return '교사 판정 · 수업 종료';
  if(g.paused)return '일시정지 · 재개 후 다시 감지';
  if(!hasStudentWindow()){
    if(!g.cameraActive)return cameraDenied?'교사 판정으로 진행 중':'카메라 연결 중';
    if(visionMode==='needs-model')return '카메라 준비를 다시 시도해 주세요.';
    if(localStep==='loading'||localStep==='warming')return '사람 인식 준비 중';
  }
  return peopleLabel();
}
function displayVotes(){
  renderCorrectionStatus();renderBodyPanel();
  const el=document.getElementById('mq-count');
  if(el){
    const s=voteText();if(el.textContent!==s)el.textContent=s;
    const level=s.startsWith('현재 인식 ')?(s.includes(' · ')?'check':'live'):'info';
    if(el.dataset&&el.dataset.level!==level)el.dataset.level=level;
  }
  const btn=document.getElementById('mq-load');
  if(btn)btn.hidden=!(state.game.cameraActive&&(state.route==='settings'||!hasStudentWindow())&&
    (state.route==='settings'||state.game.phase!=='ready')&&['failed','stalled'].includes(localStep));
  syncCameraOverlay();
}
let failedImports=0;
async function loadFaceTool(){
    const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
    // 브라우저가 캐시한 모듈 오류는 사용자가 다시 요청했을 때만 우회한다.
    const suffix=failedImports?'?retry='+failedImports:'';
    const {FaceDetector,FilesetResolver}=await import(base+'/vision_bundle.mjs'+suffix).catch(err=>{failedImports++;throw err});
    const lib=await FilesetResolver.forVisionTasks(base+'/wasm');
    return  FaceDetector.createFromOptions(lib,{
      baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'},
      runningMode:'VIDEO',minDetectionConfidence:0.62});
}
let faceLoading=null;
function faceTool(){
 if(visionTask&&visionMode==='local')return Promise.resolve(visionTask);
 if(!faceLoading){
   faceLoading=new Promise((resolve,reject)=>{
     let expired=false;
     const timer=setTimeout(()=>{expired=true;reject(Error('감지 도구 시간 초과'))},60000);
     loadFaceTool().then(task=>{
       clearTimeout(timer);
       if(expired)task.close?.();else resolve(task);
     },err=>{clearTimeout(timer);reject(err)});
   }).finally(()=>{faceLoading=null});
 }
 return faceLoading;
}
async function useLocalDetector(){
 const g=state.game,gen=cameraGeneration;
 if(!g.cameraActive||state.route==='play'&&hasStudentWindow())return;
 if(localStep==='loading')return;
 const cached=visionMode==='local'&&visionTask&&bodyMode.status==='on';
 const needFace=visionMode!=='local'||!visionTask;
 resetVotes();
 if(needFace)visionMode='loading';
 visionStatus=cached?'':'사람 인식 프로그램 다운로드 중';
 reportCamera(cached?'warming':'loading');
 const bodyReady=prepareBody();
 try{
   if(needFace){
     visionTask=await faceTool();visionMode='local';
   }
   await bodyReady;
 }catch{
   visionMode='needs-model';visionStatus='인식 준비 실패 · 다시 시도해 주세요';
   if(gen===cameraGeneration&&g.cameraActive){closeBodyMode();reportCamera('failed')}
   return;
 }
 if(gen!==cameraGeneration||!g.cameraActive)return;
 resetVotes();visionStatus='';
 reportCamera('warming');
 frameDeadline=setTimeout(()=>{
   if(gen===cameraGeneration&&localStep==='warming')reportCamera('stalled');
 },15000);
}
function visionMissing(){
  visionMode='needs-model';visionStatus='감지 도구가 필요합니다 · 교사 판정';
  resetVotes();reportCamera('failed');
}
function observedHead(box,vw,vh,mirror){
  const x=box?.x??box?.originX,y=box?.y??box?.originY;
  if(![x,y,box?.width,box?.height,vw,vh].every(Number.isFinite)||box.width<=0||box.height<=0||vw<=0||vh<=0)return null;
  const cx=(x+box.width/2)/vw,cy=(y+box.height/2)/vh;
  if(cx<0||cx>1||cy<0||cy>1)return null;
  return {x:mirror?1-cx:cx,y:cy,headRadius:Math.max(.035,box.height/vh*.55),eliminated:false};
}
async function detectFacesOnVideoFrame(video){
  const g=state.game,now=performance.now();
  if(now-lastHeadsAt>FRAME_AGE_MS){g.detectedHeads=[];clearCandidates()}
  if(localStep==='loading'||bodyMode.status==='loading'||!g.cameraActive||!video||video.readyState<2||g.detectBusy||now-g.lastDetectAt<120||g.paused&&state.route==='play'&&localStep!=='warming')return;
  if(state.route==='play'&&localStep!=='warming'&&!['ready','reading','answering','revival_intro'].includes(g.phase))return;
  if(!visionMode){
    try{g.faceDetector=new window.FaceDetector({fastMode:false,maxDetectedFaces:40});visionMode='native'}
    catch{visionMissing();return}
  }
  if(visionMode!=='local'&&visionMode!=='native')return;
  if(!Number.isFinite(video.currentTime)||lastVideo===video&&video.currentTime<=lastStamp)return;
  const track=g.videoStream?.getVideoTracks?.()[0];
  if(track&&(track.readyState!=='live'||track.muted||!track.enabled)){
    if(voteActive()&&isStudentDisplayMode&&voteFrames.length)recordVote(voteFrame([],zoneCount(),voteClock()));
    resetVotes();return;
  }
  lastStamp=video.currentTime;lastVideo=video;g.lastDetectAt=now;
  const at=voteClock(),generation=cameraGeneration,sample=sampleGeneration;
  const {videoWidth:vw,videoHeight:vh}=video,mirror=g.mirrorCamera;
  g.detectBusy=true;
  try{
    let faces,rows=null;
    if(bodyMode.status==='on'){
      try{
        const joint=await makeJointFrame(video,vw,vh,now);
        faces=joint.faces;rows=joint.rows;
      }catch{
        if(generation===cameraGeneration&&sample===sampleGeneration)bodyFailure();
        return;
      }
    }else faces=visionMode==='native'?await g.faceDetector.detect(video):fullAndCrops(video,vw,vh,now);
    if(generation!==cameraGeneration||sample!==sampleGeneration||!video.isConnected||!g.cameraActive||mirror!==g.mirrorCamera)return;
    const elapsed=performance.now()-now;
    if(rows)noteBodyTiming(elapsed);
    if(elapsed>FRAME_AGE_MS){
      roomReading=null;
      g.detectedHeads=[];clearCandidates();clearPositions();voteFrames=[];
      return;
    }
    const {heads,pending,invalid}=acceptFaces(faces,vw,vh,mirror,visionMode==='local',at,rows);
    if(rows&&state.route==='play'&&voteActive()&&!bodyMode.reason)bodyMode.reason=bodyZones(heads,zoneCount());
    if(rows&&invalid)bodyMode.reason='후보 위치를 확인할 수 없습니다';
    if(localStep==='warming'||localStep==='stalled')reportCamera('ok');
    for(const head of heads)evaluateParticipantZone(head,state.route==='settings'?(state.settingsPreviewMode==='OX'?2:4):zoneCount());
    updatePeople(invalid?0:heads.length,countHint(heads,pending,invalid));
    lastHeadsAt=now;visionStatus=invalid?'감지 범위 확인 · 교사 판정':'';
    g.detectedHeads=invalid?[]:heads;
    refreshMarkers(g.detectedHeads,now);
    if(voteActive()){
      if(pending||invalid||bodyMode.reason){
        clearPositions();
        recordVote(voteFrame([],zoneCount(),at));
      }else recordVote(voteFrame(heads,zoneCount(),at));
    }
  }catch{
    if(generation===cameraGeneration&&sample===sampleGeneration){
      if(bodyMode.status==='on')closeBodyMode();
      visionTask?.close?.();visionTask=null;visionMissing();
    }
  }finally{if(generation===cameraGeneration)g.detectBusy=false}
}

// 문항 내 임시 번호. 위치는 감지 창에만 두며 배치가 불확실해지면 다시 부여한다.
let previousPoints=[],previousAt=-Infinity,trackGroup=0;
function clearPositions(){
  previousPoints=[];previousAt=-Infinity;trackGroup++;
}
function followPositions(heads,at){
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  let ordered=[];
  const elapsed=at-previousAt;
  if(elapsed<=0||elapsed>350||previousPoints.length!==heads.length)clearPositions();
  for(let i=0;i<heads.length;i++)for(let j=i+1;j<heads.length;j++){
    if(dist(heads[i],heads[j])<Math.max(.045,.48*(heads[i].headRadius+heads[j].headRadius))){
      clearPositions();return null;
    }
  }
  if(previousPoints.length){
    const taken=new Set();
    for(const point of previousPoints){
      const ranking=heads.map(h=>({h,d:dist(point,h)})).sort((a,b)=>a.d-b.d);
      const {h,d}=ranking[0];
      if(taken.has(h)||d>Math.min(.14,.04+elapsed*.00042)||ranking[1]?.d-d<.026||
          previousPoints.some(other=>other!==point&&dist(h,other)-d<.026)){
        clearPositions();return null;
      }
      taken.add(h);ordered.push(h);
    }
  }else{
    ordered=[...heads].sort((a,b)=>a.x-b.x||a.y-b.y);
  }
  previousAt=at;previousPoints=ordered.map(({x,y})=>({x,y}));
  ordered.forEach((p,i)=>{p.tag=i+1});
  return ordered.map(p=>p.status==='outside'?-2:p.status==='boundary'?-1:p.choiceIndex);
}
function trackingFrame(heads,frame){
  const picks=followPositions(heads,frame.at);
  return {...frame,picks,group:trackGroup};
}
function validPositions(f){
  if(!Number.isSafeInteger(f.group)||f.group<0)return false;
  if(f.picks===null)return true;
  if(!Array.isArray(f.picks)||f.picks.length>39)return false;
  const sums=Array(f.counts.length+2).fill(0);
  for(const i of f.picks){
    if(!Number.isInteger(i)||i< -2||i>=f.counts.length)return false;
    sums[i+2]++;
  }
  return [f.outside,f.boundary,...f.counts].every((n,i)=>sums[i]===n);
}
function choiceStatus(frame,needed){
  if(frame.picks===null)return '겹침 또는 위치 불확실';
  const n=frame.picks.length;
  if(n!==needed)return '참여 '+needed+'명 중 감지 '+n+'명';
  if(frame.boundary||frame.outside)return '경계 '+frame.boundary+'명 · 구역 밖 '+frame.outside+'명';
  return '';
}
function survivalPlan(q,r,g){
  const s=g.survival;
  if(!s||r.reason||r.boundary||r.outside||r.correct+r.wrong!==s.expected||!Array.isArray(r.picks)||r.picks.length!==s.expected)return null;
  const lost=r.picks.flatMap((choice,i)=>choice!==q.answerIndex?[i+1]:[]);
  if(r.wrong!==lost.length)return null;
  let next=r.correct,explain='오답 '+lost.length+'명 · 생존 '+next+'명',stop=false;
  if(next===0){
    if(g.allEliminatedRule==='end_game'){explain='전원 탈락 · 종료';stop=true}
    else if(g.allEliminatedRule==='revive_all'){next=s.total;explain='전원 부활 · '+next+'명'}
    else {next=s.alive;explain='문제 무효 · 직전 인원 '+next+'명 유지'}
  }else if(g.targetSurvivors>0&&s.total>g.targetSurvivors&&next<=g.targetSurvivors){
    stop=true;explain='목표 달성 · 생존 '+next+'명';
  }
  return {next,stop,explain,lost};
}
function attemptRound(q){
  const g=state.game,r=lockVotes(q),plan=survivalPlan(q,r,g);
  if(g.survival&&!plan){
    g.hold=friendlyReason(r.reason)||'참여 인원을 다시 확인하세요';
    g.phase='hold';g.paused=false;resetVotes();
    render();initCameraAndGameLoop();return false;
  }
  g.roundResult=plan?{...r,plan}:r;resetVotes();return true;
}
function decideRound(action){
  const g=state.game,s=g.survival;
  if(isStudentDisplayMode||state.route!=='play'||!s||!['hold','revealed'].includes(g.phase))return;
  if(action==='again'){presentCurrentQuestion();return}
  if(!['apply','skip'].includes(action))return;
  const plan=g.roundResult?.plan;
  if(action==='apply'&&(!plan||g.phase!=='revealed'))return;
  if(action==='skip'&&!window.confirm('이 문항은 결과에 반영하지 않고 직전 생존 인원을 유지할까요?'))return;
  if(action==='apply')s.alive=plan.next;
  g.hold='';g.roundResult=null;
  if(action==='apply'&&plan.stop){
    g.specialBannerText=plan.explain;g.specialBannerSub='교사가 결과를 확정했습니다.';
    g.phase='finished';g.paused=true;stopCameraAndTimers();render();return;
  }
  goToNextQuestion(true);
}
function survivalBar(g){
  const s=g.survival;
  if(!s||g.phase==='finished')return '';
  const plan=g.roundResult?.plan,waiting=['revealed','hold'].includes(g.phase);
  let text='생존 '+s.alive+'명 · 이번 문항 '+s.expected+'명 참여';
  if(g.phase==='hold')text='판정 보류 · '+g.hold+' · 생존 인원 유지';
  if(plan)text='확정 전 · '+plan.explain+(plan.lost.length?' · 이번 문항 오답 번호 '+plan.lost.join(', '):'');
  return `<section class="mq-round" aria-label="생존전 진행"><strong>${escapeHtml(text)}</strong>
    ${waiting?(isStudentDisplayMode?'<span>선생님 확인 중</span>':`
      ${plan?'<button class="mq-accept" onclick="decideRound(\'apply\')">결과 확정</button>':''}
      <button onclick="decideRound('again')">다시 제시</button>
      <button onclick="decideRound('skip')">무효로 넘기기</button>`):'<span>번호는 이번 문항에서만 사용합니다</span>'}
    </section>`;
}

// 영상, 특징점은 이 프레임에서만 사용한다. 화면에는 위치 상자와 통과 여부만 표시한다.
let marks=[],stablePoints=[],candidateTime=-Infinity;
function clearCandidates(){marks=[];stablePoints=[];candidateTime=-Infinity}
function inspectFace(f,vw,vh,mirror,local){
  const box=f?.boundingBox,h=observedHead(box,vw,vh,mirror);
  if(!h)return null;
  const w=box.width,b=box.height,x=box.x??box.originX,y=box.y??box.originY;
  let label='';
  if(w/b<.62||w/b>1.55||w<13||b<13||x<-.12*w||y<-.12*b||x+w>vw+.12*w||y+b>vh+.12*b)label='범위';
  if(!label&&local){
    const confidence=f.categories?.[0]?.score;
    if(!Number.isFinite(confidence)||confidence<.80)label='신뢰도';
    else{
      const [l,r,n,m]=(f.keypoints||[]).slice(0,4).map(p=>({x:(p.x*vw-x)/w,y:(p.y*vh-y)/b}));
      if(![l,r,n,m].every(p=>p&&p.x>=-.08&&p.x<=1.08&&p.y>=-.08&&p.y<=1.08)
       ||Math.abs(l.x-r.x)<.14||Math.abs(l.y-r.y)>.29||m.y<(l.y+r.y)/2+.11||
       n.y<(l.y+r.y)/2-.04||n.y>m.y+.06||Math.abs(n.x-(l.x+r.x)/2)>.35)label='특징점';
    }
  }
  if(!label&&!local&&f.landmarks?.length){
    const eyes=f.landmarks.filter(l=>l.type==='eye').flatMap(l=>l.locations||[]);
    const mouth=f.landmarks.find(l=>l.type==='mouth')?.locations?.[0];
    if(eyes.length&&mouth&&mouth.y<=Math.min(...eyes.map(p=>p.y)))label='특징점';
  }
  return {...h,w:w/vw,h:b/vh,label,score:f.categories?.[0]?.score||0};
}
function overlap(a,b){
  const span=(l,w,r,h)=>Math.max(0,Math.min(l+w/2,r+h/2)-Math.max(l-w/2,r-h/2));
  const area=span(a.x,a.w,b.x,b.w)*span(a.y,a.h,b.y,b.h);
  return area/(a.w*a.h+b.w*b.h-area);
}
function acceptFaces(faces,vw,vh,mirror,local,at,rows=null){
  marks=faces.map(f=>inspectFace(f,vw,vh,mirror,local)).filter(Boolean).sort((a,b)=>b.score-a.score);
  const malformed=marks.length!==faces.length;
  if(rows){
    const distinct=[];
    for(const m of marks)if(!m.label){
      if(distinct.some(p=>sameCandidate(p,m)))m.label='중복';else distinct.push(m);
    }
    const joined=fuseParticipants(marks,rows,vw,vh,mirror);
    bodyMode.reason=joined.reason;
    marks.push(...joined.additions);
  }
  const hits=[],usable=at-candidateTime<=350&&at>candidateTime?stablePoints.slice():[];
  for(const p of marks){
    if(p.label)continue;
    if(hits.some(q=>overlap(p,q)>.68)){p.label='중복';continue}
    let best=.115,idx=-1;
    usable.forEach((q,i)=>{
      const d=Math.hypot(q.x-p.x,q.y-p.y);
      if(d<best&&Math.max(q.h,p.h)<1.7*Math.min(q.h,p.h)){idx=i;best=d}
    });
    const old=idx<0?null:usable.splice(idx,1)[0];
    p.run=old?Math.min(3,old.run+1):1;
    if(p.run<3)p.label='확인 중';
    hits.push(p);
  }
  stablePoints=hits.map(({x,y,h,run})=>({x,y,h,run}));candidateTime=at;
  return {heads:hits.filter(p=>!p.label).map(({x,y,headRadius,eliminated,w,h,source})=>({x,y,headRadius,eliminated,w,h,source:source||'face'})),
    pending:hits.some(p=>p.run<3),invalid:malformed||faces.length>=40||hits.length>=40};
}
function checkSummary(){
  if(localStep==='loading'||localStep==='warming')return '사람 인식 준비 중';
  if(localStep==='failed'||localStep==='stalled')return '카메라 준비를 다시 시도해 주세요.';
  return peopleLabel();
}
