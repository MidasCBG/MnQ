// 데이터 형식과 브라우저 저장을 화면 코드에서 분리한다.
const QuizStore = (() => {
  const key = 'mq_quizzes_v1', previous = 'mq_previous_v130', damaged = 'mq_unreadable_v130';
  const format = 'MoveAndQuiz.library';
  function requireValue(ok, message='백업의 퀴즈 형식이 올바르지 않습니다.') {
    if (!ok) throw new Error(message);
  }
  function str(value, fallback='') {
    const result = value === undefined ? fallback : value;
    requireValue(typeof result === 'string');
    return result;
  }
  function quiz(input) {
    requireValue(input && typeof input === 'object' && /^[a-zA-Z0-9_-]{1,160}$/.test(str(input.id)));
    requireValue(Array.isArray(input.questions) && input.questions.length > 0);
    requireValue(Array.isArray(input.categories ?? []) && typeof input.title === 'string');
    const questions = input.questions.map((q,i) => {
      requireValue(q && (q.type === 'OX' || q.type === '4CHOICE'));
      requireValue(Array.isArray(q.options) && q.options.length === (q.type==='OX' ? 2 : 4));
      requireValue(Number.isInteger(q.answerIndex) && q.answerIndex>=0 && q.answerIndex<q.options.length);
      const stage = str(q.stage,'main');
      requireValue(['main','revival'].includes(stage) && typeof q.question==='string');
      return {id:str(q.id,'q'+i),stage,type:q.type,question:q.question,
        options:q.options.map(v=>{requireValue(typeof v==='string');return v}),
        answerIndex:q.answerIndex,explanation:str(q.explanation)};
    });
    return {id:input.id,title:input.title,grade:str(input.grade),categories:(input.categories??[]).map(v=>str(v)),
      updatedAt:str(input.updatedAt),isSample:input.isSample===true,questions};
  }
  function list(input) {
    requireValue(Array.isArray(input) && input.length>0, '비어 있거나 읽을 수 없는 보관함입니다.');
    const result=input.map(quiz);
    requireValue(new Set(result.map(q=>q.id)).size===result.length, '파일 안에 중복된 퀴즈 번호가 있습니다.');
    return result;
  }
  function pack(items) {
    return JSON.stringify({format,version:1,created:new Date().toISOString(),quizzes:list(items)},null,2);
  }
  function unpack(text) {
    let data;
    try { data=JSON.parse(text.replace(/^\uFEFF/,'')); }
    catch { throw new Error('파일을 읽을 수 없습니다. 무브앤퀴즈에서 받은 퀴즈 파일인지 확인하세요.'); }
    requireValue(data && data.format===format && data.version===1,'무브앤퀴즈 보관함 백업 파일을 선택하세요.');
    return list(data.quizzes);
  }
  function signature(q) {
    return JSON.stringify([q.title,q.grade,q.categories,q.questions.map(({id,...item})=>item)]);
  }
  function merge(current,incoming) {
    const items=current.slice(),ids=new Set(items.map(q=>q.id)),seen=new Set(items.map(signature));
    let copies=0;
    for (const q of list(incoming)) {
      if (seen.has(signature(q))) continue;
      let id=q.id;
      if (ids.has(id)) {
        let n=1;
        do {id='copy_'+(n++)+'_'+q.id.slice(-100)} while(ids.has(id));
        copies++;
      }
      items.push({...q,id});
      ids.add(id);
    }
    return {items,copies,added:items.length-current.length,skipped:incoming.length-items.length+current.length};
  }
  function open(db,samples) {
    let raw,rows,mode;
    try {
      raw=db.getItem(key);
      rows=raw===null ? list(samples) : list(JSON.parse(raw));
      mode='ready';
    } catch {
      mode=typeof raw==='string' ? 'damaged':'unavailable';
      rows=list(samples);
    }
    function readOld(which,email) {
      const value=db.getItem(which==='previous'?previous:'mq_gdrive_cloud_'+email);
      requireValue(value!==null,'이 브라우저에 해당 사본이 없습니다.');
      return list(JSON.parse(value));
    }
    function commit(next,recover=false) {
      requireValue(mode==='ready'||(mode==='damaged' && recover),'보관함 보호 중입니다. 이 기기 목록 아래에서 ‘파일로 옮기기·복구’를 열어 주세요.');
      const clean=list(next),value=JSON.stringify(clean);
      const check=()=>requireValue(db.getItem(key)===raw,'다른 창에서 보관함을 변경했습니다. 초안을 파일로 보관하고 새로고침하세요.');
      check();
      if (value===raw) return clean;
      if (raw!==null) {
        const dest=mode==='damaged'?damaged:previous;
        if(mode==='damaged') requireValue(db.getItem(dest)===null || db.getItem(dest)===raw,
          '보존 중인 손상 원본이 있어 교체를 중단했습니다. 별도 파일로 보관하세요.');
        db.setItem(dest,raw);
        requireValue(db.getItem(dest)===raw,'이전 버전 보존에 실패했습니다.');
      }
      check();
      db.setItem(key,value);
      requireValue(db.getItem(key)===value,'저장 결과를 확인할 수 없습니다. 새로고침 전에 초안을 내려받으세요.');
      raw=value;mode='ready';rows=clean;
      return rows;
    }
    return {get mode(){return mode},get rows(){return rows},get original(){return raw},commit,readOld};
  }
  return {open,pack,unpack,merge};
})();
