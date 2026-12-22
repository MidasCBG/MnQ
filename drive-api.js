// Drive v3: 내 드라이브의 앱이 만든 전용 폴더와 퀴즈 파일만 사용한다.
const MQ_DRIVE_SCOPE='https://www.googleapis.com/auth/drive.file';
const MQ_FOLDER_TYPE='application/vnd.google-apps.folder';
const MQ_QUIZ_TAG='mnq-quiz-1',MQ_FOLDER_TAG='mnq-folder-1';
const MQ_FIELDS='id,name,mimeType,appProperties,modifiedTime,createdTime,version,ownedByMe,shared,trashed,parents,size';
function mqDriveProblem(message,code=0){
  return Object.assign(new Error(message),{drive:true,code});
}
function mqDriveApi(access,valid){
  const base='https://www.googleapis.com/drive/v3/';
  const upload='https://www.googleapis.com/upload/drive/v3/files';
  const idOK=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,256}$/.test(id);
  const assertActive=()=>{if(!valid())throw mqDriveProblem('연결이 종료되었습니다. 다시 로그인해 주세요.',401)};
  async function request(path,params={},opts={},raw=false){
    assertActive();
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),45000);
    try{
      const url=(path.startsWith('upload')?upload+path.slice(6):base+path)+'?'+new URLSearchParams(params);
      const res=await fetch(url,{...opts,signal:controller.signal,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
        headers:{...(opts.headers||{}),Authorization:'Bearer '+access}});
      assertActive();
      if(!res.ok){
        let reason='';
        try{const {error}=await res.json();reason=error?.errors?.[0]?.reason||error?.details?.[0]?.reason||''}catch{}
        const msg={401:'로그인 시간이 지났습니다. Google 계정을 다시 연결하세요.',403:'Drive 접근이 거부되었습니다. Drive API 사용 설정, 계정 권한, 학교 정책을 확인하세요.',404:'파일 또는 폴더를 찾을 수 없습니다. 목록을 새로고침하세요.',429:'요청이 많습니다. 잠시 후 새로고침하세요.'};
        if(reason==='storageQuotaExceeded')throw mqDriveProblem('Drive 저장 공간이 부족합니다.',403);
        throw mqDriveProblem(msg[res.status]||'Drive 요청을 완료하지 못했습니다. 목록을 확인하세요. ('+res.status+')',res.status);
      }
      const result=raw?await res.text():await res.json();
      assertActive();
      return result;
    }catch(err){
      if(err?.drive)throw err;
      throw mqDriveProblem('통신 결과를 확인할 수 없습니다. 저장 중이었다면 다시 저장하기 전에 목록을 새로고침하세요.');
    }finally{clearTimeout(timer)}
  }
  function managed(x,tag){
    return idOK(x?.id)&&x.ownedByMe===true&&x.trashed===false&&x.shared===false&&x.appProperties?.mnq===tag&&
      x.mimeType===(tag===MQ_FOLDER_TAG?MQ_FOLDER_TYPE:'application/json');
  }
  async function find(tag,parent){
    if(parent&&!idOK(parent))throw mqDriveProblem('폴더 정보를 확인할 수 없습니다.');
    const query=["trashed = false","'me' in owners","appProperties has { key='mnq' and value='"+tag+"' }"];
    if(parent)query.push("'"+parent+"' in parents");
    const items=[],pages=new Set();
    let pageToken;
    do{
      const res=await request('files',{q:query.join(' and '),spaces:'drive',corpora:'user',pageSize:'100',
        fields:'nextPageToken,incompleteSearch,files('+MQ_FIELDS+')',...(pageToken?{pageToken}:{})});
      if(res.incompleteSearch||!Array.isArray(res.files))throw mqDriveProblem('Drive의 전체 목록을 확인하지 못했습니다. 다시 확인하세요.');
      for(const x of res.files)if(managed(x,tag)&&(!parent||x.parents?.includes(parent)))items.push(x);
      pageToken=res.nextPageToken;
      if(pageToken&&pages.has(pageToken))throw mqDriveProblem('목록을 끝까지 확인하지 못했습니다.');
      pages.add(pageToken);
    }while(pageToken);
    return items;
  }
  async function check(id,tag,parent){
    if(!idOK(id))throw mqDriveProblem('잘못된 파일 식별자입니다.');
    const x=await request('files/'+id,{fields:MQ_FIELDS});
    if(x.id!==id||!managed(x,tag)||(parent&&!x.parents?.includes(parent)))
      throw mqDriveProblem('공유되었거나 다른 위치로 이동한 항목입니다. 내 드라이브의 비공개 폴더와 파일을 확인하세요.');
    return x;
  }
  async function identify(){
    const {user}=await request('about',{fields:'user(emailAddress,permissionId)'});
    if(!user?.permissionId||!user.emailAddress)throw mqDriveProblem('현재 Google 계정을 확인할 수 없습니다.');
    return {owner:user.permissionId,email:user.emailAddress};
  }
  async function folders(){
    let roots=await find(MQ_FOLDER_TAG);
    if(!roots.length){
      const folder=await request('files',{fields:MQ_FIELDS},{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},
        body:JSON.stringify({name:'무브앤퀴즈',mimeType:MQ_FOLDER_TYPE,parents:['root'],appProperties:{mnq:MQ_FOLDER_TAG}})});
      if(!managed(folder,MQ_FOLDER_TAG))throw mqDriveProblem('전용 폴더의 비공개 상태를 확인할 수 없습니다.');
      roots=[folder];
    }
    return roots.sort((a,b)=>a.createdTime.localeCompare(b.createdTime)||a.id.localeCompare(b.id));
  }
  async function list(roots){
    const all=[];
    for(const root of roots){
      await check(root.id,MQ_FOLDER_TAG);
      const files=await find(MQ_QUIZ_TAG,root.id);
      for(const file of files)all.push({...file,folder:root.id});
    }
    return all.sort((a,b)=>b.modifiedTime.localeCompare(a.modifiedTime));
  }
  function unpack(content){
    let records;
    try{records=QuizStore.unpack(content)}catch{throw mqDriveProblem('무브앤퀴즈의 올바른 퀴즈 파일이 아닙니다. 원본은 그대로 두었습니다.')}
    if(records.length!==1||records[0].isSample)throw mqDriveProblem('개별 퀴즈 파일 한 개만 열 수 있습니다.');
    return records[0];
  }
  async function checkCurrent(file){
    await check(file.folder,MQ_FOLDER_TAG);
    const current=await check(file.id,MQ_QUIZ_TAG,file.folder);
    if(current.modifiedTime!==file.modifiedTime||current.version!==file.version)
      throw mqDriveProblem('다른 곳에서 바뀐 퀴즈입니다. 수정본은 새 퀴즈로 저장하거나 보관함을 새로고침하고 다시 열어 주세요.');
    return current;
  }
  async function trash(file){
    await checkCurrent(file);
    const reply=await request('files/'+file.id,{fields:'id,trashed'},{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})});
    if(reply.id!==file.id||reply.trashed!==true)throw mqDriveProblem('휴지통으로 이동했는지 확인할 수 없습니다. 새로고침해 주세요.');
  }
  async function download(file){
    const current=await checkCurrent(file);
    if(Number(current.size)>32*1024*1024)throw mqDriveProblem('이 파일은 현재 브라우저에서 열 수 있는 32MB를 넘습니다.');
    const content=await request('files/'+file.id,{alt:'media'},{},true);
    return unpack(content);
  }
  async function write(folder,record,existing=null){
    // 사용자가 연 파일 ID만 갱신한다. 완료 응답이 불확실하면 자동 재시도하지 않는다.
    const text=QuizStore.pack([record]),clean=unpack(text);
    const size=new TextEncoder().encode(text).byteLength;
    if(size>5*1000*1000)throw mqDriveProblem('이 퀴즈는 간편 업로드 크기인 5MB를 넘습니다. ‘파일로 다운로드’에서 ‘무브앤퀴즈 파일’을 눌러 보관하세요.');
    const safe=clean.title.replace(/[\x00-\x1f\\/:*?"<>|]/g,' ').trim().slice(0,100)||'제목 없는 퀴즈';
    const name=safe+' · '+new Date().toISOString().slice(0,19).replace('T',' ').replace(/:/g,'-')+' UTC.json';
    const metadata={name,mimeType:'application/json',parents:[folder],appProperties:{mnq:MQ_QUIZ_TAG,count:String(clean.questions.length)}};
    // 긴 분류는 검색용 속성의 바이트 한도를 넘으면 원문에만 보관한다.
    const tags=JSON.stringify([clean.grade,clean.categories]);
    const enc=new TextEncoder();
    metadata.appProperties.tags=enc.encode(tags).length<=120?tags:'';
    metadata.appProperties.title=enc.encode(clean.title).length<=119?clean.title:'';
    if(existing){
      if(folder!==existing.folder)throw mqDriveProblem('폴더가 변경되었습니다. 다시 열어 주세요.');
      delete metadata.parents;
      await checkCurrent(existing);
    }else await check(folder,MQ_FOLDER_TAG);
    const boundary='mnq_'+crypto.randomUUID().replace(/-/g,'');
    const body=['--'+boundary,'Content-Type: application/json; charset=UTF-8','',JSON.stringify(metadata),
      '--'+boundary,'Content-Type: application/json','',text,'--'+boundary+'--',''].join('\r\n');
    const file=await request(existing?'upload/'+existing.id:'upload',{uploadType:'multipart',fields:MQ_FIELDS},{method:existing?'PATCH':'POST',
      headers:{'Content-Type':'multipart/related; boundary='+boundary},body});
    if((existing&&existing.id!==file.id)||!managed(file,MQ_QUIZ_TAG)||!file.parents?.includes(folder)||Number(file.size)!==size)
      throw mqDriveProblem('저장 결과를 확인하지 못했습니다. 중복 저장 전에 Drive에서 확인하세요.');
    return {...file,folder};
  }
  return Object.freeze({identify,folders,list,download,write,trash});
}
