// 좌표를 그릴 때만 위치를 완화한다. 투표와 구역 계산은 새로 검출한 원래 위치만 사용한다.
const BADGE_HOLD_MS=700,FRAME_AGE_MS=350;
let slowPasses=0;
let anchors=[], distanceAssist=true, tileCanvas=null, detectorTimestamp=-1, tileWarning='';
function resetMarkers(){
  anchors=[];
  if(tileCanvas){tileCanvas.width=1;tileCanvas=null}
}
function refreshMarkers(people,now){
  const old=anchors.filter(a=>now-a.at<=BADGE_HOLD_MS);
  const pairs=[];
  for(let i=0;i<people.length;i++)for(let j=0;j<old.length;j++){
    const d=Math.hypot(people[i].x-old[j].x,people[i].y-old[j].y);
    if(d<.135)pairs.push({i,j,d});
  }
  const links=new Map(),used=new Set();
  for(const p of pairs.sort((a,b)=>a.d-b.d)){
    if(links.has(p.i)||used.has(p.j))continue;
    links.set(p.i,p);used.add(p.j);
  }
  const active=people.map((person,i)=>{
    const link=links.get(i),before=link&&old[link.j];
    const mix=before&&link.d<.035 ? .44 : 1;
    const x=before?before.x+mix*(person.x-before.x):person.x;
    const y=before?before.y+mix*(person.y-before.y):person.y;
    const headRadius=before?before.headRadius+mix*(person.headRadius-before.headRadius):person.headRadius;
    return {x,y,headRadius,at:now};
  });
  const missing=old.filter((a,j)=>!used.has(j)&&active.every(p=>Math.hypot(a.x-p.x,a.y-p.y)>.065))
    .slice(0,Math.max(0,old.length-active.length));
  anchors=active.concat(missing);
}
function visibleMarkers(people,now){
  anchors=anchors.filter(p=>now-p.at<=BADGE_HOLD_MS);
  const live=people.map((p,i)=>{
    const a=anchors[i];
    return a&&Math.hypot(p.x-a.x,p.y-a.y)<.04?{...p,x:a.x,y:a.y,headRadius:a.headRadius}:p;
  });
  return live.concat(anchors.slice(live.length).map(({x,y,headRadius})=>({x,y,headRadius,recheck:true})));
}
function labelStyle(p){
  if(p.recheck)return {text:'재확인',bg:'#475569'};
  const prefix=(p.tag?'#'+p.tag+' ':'');
  if(p.eliminated)return {text:'탈락(대기)',bg:'#475569'};
  if(p.status==='boundary')return {text:prefix+'경계 · 미선택',bg:'#92400e'};
  if(p.status==='outside')return {text:prefix+'구역 밖',bg:'#be123c'};
  return {text:prefix+p.choiceText,bg:'#1d4ed8'};
}
function setDistanceAssist(value){
  slowPasses=0;distanceAssist=!!value;tileWarning='';resetVotes();displayVotes();
  if(state.route==='settings')renderCorrectionStatus();
}
function renderCorrectionStatus(){
  const panel=document.getElementById('mq-distance');
  if(panel)panel.hidden=visionMode!=='local';
  const status=document.getElementById('mq-distance-note');
  if(status){
    const value=tileWarning||(distanceAssist?'확대 영역도 검사합니다. 화면이 느리면 꺼 주세요.':'기본 감지 중');
    if(status.textContent!==value)status.textContent=value;
  }
}
function detectImage(input,time){
  detectorTimestamp=Math.max(detectorTimestamp+1,Math.ceil(time));
  return visionTask.detectForVideo(input,detectorTimestamp).detections;
}
function projectCrop(face,rect,vw,vh){
  const b=face.boundingBox;
  if(!b)return null;
  const x=b.originX??b.x,y=b.originY??b.y;
  // 잘린 얼굴은 인접 영역의 검사에 맡긴다.
  if(x<1||y<1||x+b.width>rect.w-1||y+b.height>rect.h-1)return null;
  return {boundingBox:{originX:rect.x+x,originY:rect.y+y,width:b.width,height:b.height},
    categories:face.categories,keypoints:(face.keypoints||[]).map(p=>({
      x:(rect.x+p.x*rect.w)/vw,y:(rect.y+p.y*rect.h)/vh})),crop:true};
}
function sameCandidate(a,b){
  if(overlap(a,b)>.43)return true;
  return Math.abs(a.x-b.x)<.22*Math.min(a.w,b.w)&&Math.abs(a.y-b.y)<.25*Math.min(a.h,b.h);
}
function mergeCandidates(full,extra,vw,vh){
  const keep=full.map(f=>({f,p:inspectFace(f,vw,vh,false,true)}));
  for(const f of extra){
    const p=inspectFace(f,vw,vh,false,true);
    if(!p||p.label)continue;
    const idx=keep.findIndex(t=>t.p&&sameCandidate(t.p,p));
    if(idx<0)keep.push({f,p});
    else if(keep[idx].p.label||keep[idx].p.score+.04<p.score)keep[idx]={f,p};
  }
  return keep.map(t=>t.f);
}
function fullAndCrops(video,vw,vh,time){
  const full=detectImage(video,time);
  if(!distanceAssist||tileWarning||vw<320||vh<240)return full;
  try{
    const w=Math.round(vw*.61),h=Math.round(vh*.61);
    tileCanvas||=document.createElement('canvas');
    if(tileCanvas.width!==w||tileCanvas.height!==h){tileCanvas.width=w;tileCanvas.height=h}
    const ctx=tileCanvas.getContext('2d',{alpha:false}),extra=[];
    ctx.filter='brightness(124%)';
    for(const y of [0,vh-h])for(const x of [0,vw-w]){
      if(performance.now()-time>180){
        if(++slowPasses>=3)tileWarning='처리가 느려 기본 감지로 전환했습니다. 껐다 켜면 다시 시도합니다.';
        return full;
      }
      ctx.drawImage(video,x,y,w,h,0,0,w,h);
      for(const f of detectImage(tileCanvas,time)){
        const mapped=projectCrop(f,{x,y,w,h},vw,vh);
        if(mapped)extra.push(mapped);
      }
    }
    slowPasses=0;return mergeCandidates(full,extra,vw,vh);
  }catch{
    tileWarning='보정 기능을 사용할 수 없어 기본 감지로 전환했습니다.';
    return full;
  }finally{
    if(tileCanvas)tileCanvas.getContext('2d')?.clearRect(0,0,tileCanvas.width,tileCanvas.height);
  }
}
