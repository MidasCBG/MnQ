// 화면과 전용 작업 스레드가 공유한다. 매 입력을 독립적으로 분석하고 필요한 관절만 반환한다.
async function makePoseModel(){
  const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const {PoseLandmarker,FilesetResolver}=await import(base+'/vision_bundle.mjs');
  const lib=await FilesetResolver.forVisionTasks(base+'/wasm');
  return PoseLandmarker.createFromOptions(lib,{
    baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',delegate:'CPU'},
    runningMode:'IMAGE',numPoses:39,minPoseDetectionConfidence:.47,minPosePresenceConfidence:.55,
    outputSegmentationMasks:false
  });
}
function poseJoints(rows,x0=0,width=1){
  return rows.map(row=>{
    const out={};
    for(const k of [0,7,8,11,12,13,14,23,24]){
      const p=row[k];
      if(p)out[k]={x:x0+p.x*width,y:p.y,v:p.visibility??0};
    }
    return out;
  });
}
function scanPose(model,frame,split){
  if(!split)return poseJoints(model.detect(frame).landmarks);
  const w=frame.width,h=frame.height,sw=Math.ceil(.62*w);
  const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(sw,h):document.createElement('canvas');
  tile.width=sw;tile.height=h;
  const ctx=tile.getContext('2d',{alpha:false});
  try{
    const rows=[];
    for(const x of [0,w-sw]){
      ctx.drawImage(frame,x,0,sw,h,0,0,sw,h);
      const poses=poseJoints(model.detect(tile).landmarks,x/w,sw/w);
      for(const row of poses){
        const cx=(row[11]?.x+row[12]?.x)/2;
        if(x===0?cx<.5:cx>=.5)rows.push(row);
      }
    }
    return rows;
  }finally{tile.width=1}
}
if(typeof self!=='undefined'&&typeof document==='undefined'){
  let task;
  self.onmessage=async e=>{
    const {id,frame,split}=e.data;
    try{
      if(!frame){task=await makePoseModel();self.postMessage({id,ready:true});return}
      const rows=scanPose(task,frame,split);
      self.postMessage({id,rows});
    }catch{self.postMessage({id,failed:true})}
    finally{frame?.close()}
  };
}
