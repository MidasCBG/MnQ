// 입력은 한 장의 같은 영상에서 나온 얼굴과 관절이다. 장기 식별자를 만들지 않는다.
const bodyMode={status:'off',engine:null,split:false,reason:'',slow:0,seq:0,expected:0};
function forgetBodies(){
  bodyMode.reason='';
}
function bodyPoint(row,w,h,mirror){
  const pick=(i,threshold=.55)=>{
    const p=row[i];
    return p&&Number.isFinite(p.v)&&p.v>=threshold&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&
      Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:mirror?1-p.x:p.x,y:p.y}:null;
  };
  const a=pick(11,.64),b=pick(12,.64);
  if(!a||!b)return null;
  const span=Math.hypot((a.x-b.x)*w,(a.y-b.y)*h);
  if(span<Math.max(10,w*.012)||span>w*.88||Math.abs(a.y-b.y)*h>span*.65)return null;
  const center={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  const dx=span/w,dy=span/h;
  const validLower=(p,base,elbow)=>p&&Math.abs(p.x-base.x)<dx*(elbow?1.55:1.1)
    &&p.y-base.y>dy*(elbow ? .06 : .43)&&p.y-base.y<dy*(elbow?2.0:3.5);
  const elbows=[pick(13,.56),pick(14,.56)],hips=[pick(23),pick(24)];
  const support=[];
  for(const i of [0,1]){
    const s=i?b:a;
    if(validLower(elbows[i],s,true))support.push([s,elbows[i]]);
    if(validLower(hips[i],s,false))support.push([s,hips[i]]);
  }
  if(!support.length)return null;
  const nose=pick(0,.63);
  const ears=[pick(7,.62),pick(8,.62)];
  const head=nose??(ears.every(Boolean)?{x:(ears[0].x+ears[1].x)/2,y:(ears[0].y+ears[1].y)/2}:null);
  const usable=head&&Math.abs(head.x-center.x)<.63*dx&&center.y-head.y>.12*dy&&center.y-head.y<1.07*dy;
  if(!usable&&support.length<2)return null;
  const x=usable?head.x:center.x,y=usable?head.y:center.y-.43*dy;
  if(y<0||y>1)return null;
  return {x,y,dx,dy,center,estimated:!usable,
    w:dx*.43,h:dy*.47,headRadius:Math.max(.017,.25*dy),eliminated:false,label:'',source:'body'};
}
function sameBody(a,b){
  return Math.abs(a.center.x-b.center.x)<Math.min(a.dx,b.dx)*.18&&
    Math.abs(a.center.y-b.center.y)<Math.min(a.dy,b.dy)*.16&&
    Math.abs(a.y-b.y)<.23*Math.min(a.dy,b.dy);
}
function fuseParticipants(faceMarks,rows,w,h,mirror){
  const bodies=[],faces=faceMarks.filter(f=>!f.label);
  let reason='';
  for(const row of rows){
    const body=bodyPoint(row,w,h,mirror);
    if(!body)continue;
    if(bodies.some(other=>sameBody(body,other))){
      reason='상체가 겹쳐 인원 확인 필요';continue;
    }
    bodies.push(body);
  }
  const edges=[];
  for(const p of bodies)for(const f of faces){
    const dx=Math.abs(f.x-p.x)/p.dx,dy=Math.abs(f.y-p.y)/p.dy;
    const error=Math.hypot(dx,dy);
    if(error>(p.estimated ? .59 : .46))continue;
    if(f.y>p.center.y+.04*p.dy)continue;
    const scale=f.h/p.dy;
    if(scale<.12||scale>1.13){
      reason='앞뒤 학생의 위치 확인 필요';continue;
    }
    edges.push({p,f,error});
  }
  edges.sort((a,b)=>a.error-b.error);
  const used=new Set(),taken=new Set();
  for(const e of edges){
    if(used.has(e.p)||taken.has(e.f))continue;
    if(edges.some(o=>o!==e&&(o.f===e.f||o.p===e.p)&&Math.abs(o.error-e.error)<.13)){
      reason='얼굴과 상체의 연결이 불확실합니다';
    }
    used.add(e.p);taken.add(e.f);
    e.f.source='both';e.p.matched=true;
  }
  const additions=bodies.filter(p=>!used.has(p));
  for(const p of additions){
    if(faces.some(f=>Math.abs(f.x-p.center.x)<.64*p.dx&&f.y<p.center.y&&f.y>p.center.y-1.09*p.dy))
      reason='한 사람의 중복 감지 가능성';
  }
  const total=[...faces,...additions];
  for(let i=0;i<total.length;i++)for(let j=0;j<i;j++){
    const a=total[i],b=total[j];
    if(Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)<Math.max(6,.58*Math.min(a.h,b.h)*h))
      reason='학생 위치가 겹칩니다';
  }
  if(total.length>=40||rows.length>=39)reason='감지 상한에 도달해 인원 확인 필요';
  return {additions,bodies,reason};
}
function bodyZones(people,count){
  for(const p of people){
    if(p.source!=='body')continue;
    const options=[{...p},{...p,x:p.x-p.w*.25,y:p.y-p.h*.25},{...p,x:p.x+p.w*.25,y:p.y+p.h*.25}];
    for(const o of options)evaluateParticipantZone(o,count);
    if(options.some(o=>o.choiceIndex!==options[0].choiceIndex||o.status!=='selected'))return '상체 추정 위치가 경계에 걸립니다';
  }
  return '';
}
function bodyWorker(){
  const worker=new Worker('./pose-engine.js?v=1.4.3');
  let seq=0,job=null;
  function finish(error,result){
    if(!job)return;
    const j=job;job=null;clearTimeout(j.timer);
    if(error)j.reject(Error('pose'));else j.resolve(result);
  }
  worker.onmessage=e=>{if(job?.id===e.data.id)finish(e.data.failed,e.data)};
  worker.onerror=e=>{e.preventDefault();finish(true)};
  function send(frame,split){
    if(job){frame?.close();return Promise.reject(Error('busy'))}
    return new Promise((resolve,reject)=>{
      job={id:++seq,resolve,reject,timer:setTimeout(()=>finish(true),frame?6000:45000)};
      try{worker.postMessage({id:seq,frame,split},frame?[frame]:[])}
      catch{frame?.close();finish(true)}
    });
  }
  return {init:()=>send(),run:async (frame,split)=>(await send(await createImageBitmap(frame),split)).rows,
    close(){worker.terminate();finish(true)}};
}
function closeBodyMode(){
  const b=bodyMode;
  ++b.seq;
  const engine=b.engine;b.engine=null;b.status='off';b.message='';b.slow=0;
  try{engine?.close()}catch{}
  resetVotes();
}
function bodyFailure(){
  closeBodyMode();
  bodyMode.status='error';
  bodyMode.message='기본 인식으로 전환했어요. 화면의 인원을 확인해 주세요.';
}
function prepareBody(){
  const b=bodyMode;
  if(b.status==='on'&&b.engine)return Promise.resolve();
  if(b.status==='loading')return b.pending;
  const seq=++b.seq;
  b.status='loading';b.message='';b.slow=0;
  b.pending=(async()=>{
    let timer,engine;
    try{
      if(typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&typeof createImageBitmap==='function'){
        engine=bodyWorker();b.engine=engine;await engine.init();
      }else{
        const pending=makePoseModel().then(model=>{
          if(b.seq!==seq){model.close();return}
          return {run:async(frame,split)=>scanPose(model,frame,split),close:()=>model.close()};
        });
        engine=await Promise.race([pending,new Promise((_,reject)=>{
          timer=setTimeout(()=>reject(Error('pose timeout')),45000);
        })]);
      }
      if(seq!==b.seq){engine?.close();return}
      b.engine=engine;b.status='on';b.started=performance.now();
    }catch{
      if(seq===b.seq)bodyFailure();
    }finally{clearTimeout(timer)}
  })();
  return b.pending;
}
function noteBodyTiming(elapsed){
  const b=bodyMode;
  if(elapsed<=FRAME_AGE_MS){b.slow=0;return}
  b.reason='처리 지연';
  // 일시적인 첫 실행 지연은 허용한다. 늦은 영상은 어떤 단계에서도 채점하지 않는다.
  if(localStep==='warming'&&performance.now()-b.started<3500)return;
  if(++b.slow<3)return;
  b.slow=0;
  if(b.split){b.split=false;resetVotes();return}
  if(distanceAssist&&!tileWarning){tileWarning='현재 기본 화각으로 인식합니다.';resetVotes();return}
  bodyFailure();
}

function makeJointFrame(video,vw,vh,now){
  const canvas=document.createElement('canvas');
  canvas.width=vw;canvas.height=vh;
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.drawImage(video,0,0);
  const pending=bodyMode.engine.run(canvas,bodyMode.split);
  let faces;
  try{faces=fullAndCrops(canvas,vw,vh,now)}
  catch(err){pending.catch(()=>{});canvas.width=1;throw err}
  return pending.then(rows=>({rows,faces})).finally(()=>{canvas.width=1});
}
function bodyResetCheck(){
  const value=document.getElementById('mq-expected')?.valueAsNumber;
  bodyMode.expected=Number.isInteger(value)&&value>=1&&value<=39?value:0;
  displayVotes();
}
function bodyPanel(){
  return `<div class="mq-pose" id="mq-pose" hidden>
    <div id="mq-body-settings">
      <label>점검 인원 <input type="number" min="1" max="39" step="1" placeholder="명" id="mq-expected" value="${bodyMode.expected||''}" onchange="bodyResetCheck()"></label>
      <button type="button" onclick="bodyResetCheck()">인원 확인</button>
      <div id="mq-checkcount"></div>
      <small>실제 학생 수를 입력하면 화면에 표시된 인원과 비교할 수 있어요.</small>
    </div>
  </div>`;
}
function renderBodyPanel(){
  const panel=document.getElementById('mq-pose');
  if(!panel)return;
  const b=bodyMode;
  panel.hidden=!state.game.cameraActive||localStep!=='ok';
  if(panel.hidden)return;
  const el=document.getElementById('mq-checkcount'),n=state.game.detectedHeads.length;
  const text=b.expected?'현재 '+n+'명 / 참여 '+b.expected+'명 · '+(b.expected===n&&!b.reason?'인원이 맞아요.':'학생들이 겹치지 않게 간격을 조절해 주세요.'):'';
  if(el.textContent!==text)el.textContent=text;
}
window.addEventListener('pagehide',closeBodyMode);

