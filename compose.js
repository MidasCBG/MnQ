// 출제 요청 해석. 수량은 전체 희망 수이며 한 번의 처리량과 구분한다.
const cqExample='예) 4학년이 풀 수 있는 동물 퀴즈를 OX 5개, 4지선다 5개 만들어 줘.\n예) 6학년 학생에게 적합한 상식과 넌센스 문제를 OX로 10개, 4지선다로 5개 만들어 줘.\n예) 초등 수학 원의 넓이, 원주율은 3.14로 계산해 줘.';
function cqParse(input){
  const s=input.normalize('NFKC').replace(/(\d),(?=\d{3}(?!\d))/g,'$1').trim();
  const names={'한':1,'두':2,'세':3,'네':4,'다섯':5,'여섯':6,'일곱':7,'여덟':8,'아홉':9,'열':10,'스무':20,'스물':20,'이십':20,'서른':30,'마흔':40,'쉰':50,'백':100};
  const clean=s.replace(/(?:^|\s)(스무|스물|이십|서른|마흔|다섯|여섯|일곱|여덟|아홉|쉰|한|두|세|네|열|백)\s*(?=개|문제|문항)/g,(_,x)=>' '+names[x]);
  const num=/([+-]?\d+(?:\.\d+)?)\s*(?:개|문항|문제|퀴즈)/g;
  const found=Array.from(clean.matchAll(num));
  const subject=s.match(/사회|과학|수학|국어|영어|미술|체육|음악|도덕|실과|역사|지리/)?.[0]||'자유 주제';
  const isOX=/[oO○]\s*[/·]?\s*[xX×]|참거짓/.test(s);
  const is4=/[4사]\s*지\s*선다|객관식|4선지/.test(s);
  const kind=/혼합|섞어/.test(s)||is4===isOX?'혼합':isOX?'OX':'4지선다';
  const ox=clean.match(/(?:ox|o\/x)\s*(?:로\s*)?(?:문제|문항|퀴즈)?\s*(\d+)\s*(?:개|문항|문제)/i);
  const four=clean.match(/(?:[4사]\s*지\s*선다형?|객관식)\s*(?:로\s*)?(?:문제|문항|퀴즈)?\s*(\d+)\s*(?:개|문항|문제)/);
  const split=ox&&four?[Number(ox[1]),Number(four[1])]:null;
  const countHint=found.at(-1)?.[1]??clean.match(/(?:문항|퀴즈|문제)\s*(?:수)?\s*[:=]?\s*(\d+)(?!\d|\s*지)/)?.[1];
  const count=split?split[0]+split[1]:Number(countHint??10);
  return {s,count,subject,kind,split,specified:isOX||is4||/혼합|섞어/.test(s),explicit:countHint!==undefined};
}
function cqKind(p,i){
  if(p.split)return i<p.split[0]?'OX':'4지선다';
  return p.kind==='혼합'?(i%2?'4지선다':'OX'):p.kind;
}
function cqShuffle(arr){
  const out=arr.slice();
  for(let n=out.length-1;n>0;n--){
    const i=Math.floor(Math.random()*(n+1));[out[i],out[n]]=[out[n],out[i]];
  }
  return out;
}
function cqKey(q){return mqKey(q).replace(/[.?!。？！'"“”‘’]/g,'')}
const cqPages=new WeakMap();
function cqPageStart(c){
 const list=c.draftQuestions;
 return Math.min(cqPages.get(list)||0,Math.floor(Math.max(0,list.length-1)/40)*40);
}
function cqGo(n){
 cqPages.set(state.creator.draftQuestions,n);
 render();
 document.getElementById('draft-questions-section')?.scrollIntoView({block:'start'});
}
function cqPageBar(c){
 const size=c.draftQuestions.length,k=cqPageStart(c);
 if(size<=40)return '';
 return '<div class="cq-line"><button class="mq-pagination" onclick="cqGo('+Math.max(0,k-40)+')" '+(k?'':'disabled')+'>이전</button><strong>'+(k+1)+'~'+Math.min(k+40,size)+' / '+size+'문항</strong><button class="mq-pagination" onclick="cqGo('+(k+40)+')" '+(k+40<size?'':'disabled')+'>다음</button></div>';
}


// 출제 방법과 문항 모으기는 새로고침 전까지만 유지한다.
const maker={page:'menu',collect:false,groups:[],grades:[6],subjects:[],count:10,kind:'혼합',shuffle:true};
const mqSubjects=['국어','사회','수학','과학','영어','실과','체육','음악','미술'];
const mqMethods={
 bank:['무브앤퀴즈 제공 문제','학년과 과목을 골라 바로 출제해요.','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14M6 9l2 .4M16 9.4l2-.4','#2356bd','#e1edff'],
 files:['파일 열기','엑셀이나 퀴즈 파일을 불러와요.','M3 18V5a1 1 0 0 1 1-1h5l2 3h9v3M3 19l3-9h16l-3 9H3Z','#08745e','#dcf6ed'],
 mix:['문제 모아 섞기','직접 쓴 문제와 여러 곳에서 가져온 문제를 섞어요.','M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 4-3h3m-3-3 3 3-3 3','#923d07','#ffeed5'],
 ai:['Gemini로 만들기','원하는 주제로 AI에 출제를 요청해요.','M10 4q0 8 8 8-8 0-8 9 0-9-8-9 8 0 8-8ZM19 2v6m-3-3h6M19 16v5m-2.5-2.5h5','#7042c1','#f0e8ff'],
 manual:['직접 작성','질문과 보기, 정답을 직접 입력해요.','M4 16 16 4l4 4L8 20l-5 1ZM13 7l4 4M13 20h8','#a63659','#fce6ef'],
 practice:['지문으로 초안 만들기','붙여넣은 글을 한 문장씩 나눠 편집해요.','M4 3h12l4 4v14H4ZM14 3v6h6M8 13h8m-8 4h5','#14687c','#ddf4f8']
};
function mkIcon(k){
 const [, ,d,ink,wash]=mqMethods[k];
 return `<span class="mk-icon" style="background:${wash};color:${ink}"><svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg></span>`;
}
function mkGo(page,collect=false){
 if(mqReview||mnAssist)return;
 maker.page=page;maker.collect=collect;
 if(page==='practice')state.creator.mainMode='practice';
 if(page==='manual'&&!collect)state.creator.mainMode='manual';
 if(page==='ai')return mnOpen();
 render();
 const box=document.getElementById('mk-heading');
 box?.focus({preventScroll:true});box?.scrollIntoView({block:'nearest'});
 if(typeof window.scrollTo==='function')window.scrollTo(0,0);
}
function mkReset(page='menu'){maker.page=page;maker.collect=false}
function mkMenu(c){
 const n=c.draftQuestions.length,total=mkSize();
 return `<section class="page-shell mk-menu">
 <div class="mk-title"><div><h2 id="mk-heading" tabindex="-1">퀴즈 만들기</h2><p>어떤 방법으로 시작할까요?</p></div>
 ${n?`<button class="mk-alt" onclick="mkGo('edit')">이어서 편집 · ${n}문항 →</button>`:''}</div>
 <div class="mk-grid">${Object.entries(mqMethods).map(([k,[title,desc]])=>`<button class="mk-choice" data-method="${k}" onclick="mkGo('${k}')">
 ${mkIcon(k)}<span class="mk-copy"><strong>${title}</strong><small>${desc}</small></span>
 ${k==='bank'?'<span class="mk-tag">AI 없이</span>':k==='mix'&&total?`<span class="mk-tag">${total}문항</span>`:''}
 <svg class="mk-arr" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="2" fill="none"/></svg></button>`).join('')}</div></section>`;
}
function mkHeader(){
 const m=maker,k=m.page,back=m.collect?'mix':'menu';
 return `<div class="mk-head"><button class="mk-back" onclick="mkGo('${back}')">← ${m.collect?'모은 문제로':'만들기 방법'}</button>
 <h2 tabindex="-1" id="mk-heading">${mqMethods[k]?.[0]||'문항 편집'}</h2>
 ${m.collect?`<strong>모은 문제 ${mkSize()}개</strong>`:k==='edit'?`<button class="mk-alt" onclick="mkGo('mix')">문제 모아 섞기</button>`:''}</div>`;
}
function mkPools(){
 return maker.grades.flatMap(grade=>mqSubjects.filter(s=>!maker.subjects.length||maker.subjects.includes(s)).map(subject=>({grade,subject,items:mqLessons[grade]?.[subject]})).filter(x=>x.items?.length));
}
function mkSelect(kind,val,el){
 let a=maker[kind];
 if(!val)a=[];
 else if(a.includes(val)){
   if(kind==='grades'&&a.length===1)return showToast('학년을 하나 이상 선택하세요.');
   a=a.filter(v=>v!==val);
 }else a=[...a,val];
 if(kind==='subjects'&&a.length===mqSubjects.length)a=[];
 maker[kind]=a;
 if(kind==='grades')maker.subjects=maker.subjects.filter(s=>a.some(g=>mqLessons[g]?.[s]?.length));
 const id=el.id;render();document.getElementById(id)?.focus({preventScroll:true});
}
function mkBank(){
 const m=maker,cap=mkPools().reduce((n,g)=>n+g.items.length,0);
 const pill=(kind,v,label,on,off=false)=>`<button id="b-${kind}-${v}" aria-pressed="${on}" ${off?'disabled title="아직 제공 문제가 없어요"':''} onclick="mkSelect('${kind}',${typeof v==='number'?v:"'"+v+"'"},this)">${on?'✓ ':''}${label}</button>`;
 return `<section class="mk-box">
 <h3>${mqLabel.bank}</h3>
 <p>무브앤퀴즈에 포함된 문제를 사용해요. PC나 드라이브 파일을 검색하지 않아요.</p>
 <div class="mk-strip">2022 개정 교육과정 참고 · 초등 6학년 복습용 · AI 사용 없음</div>
 <fieldset><legend>학년 <small>여러 학년을 함께 선택할 수 있어요. 회색 학년은 준비 중이에요.</small></legend><div class="mk-pills">
 ${[1,2,3,4,5,6].map(g=>pill('grades',g,g+'학년',m.grades.includes(g),!Object.values(mqLessons[g]||{}).some(x=>x.length))).join('')}</div></fieldset>
 <fieldset><legend>과목 <small>숫자는 제공 문항 수예요. 여러 과목을 고르면 고르게 뽑아요.</small></legend><div class="mk-pills">${pill('subjects','','전체 과목',!m.subjects.length)}
 ${mqSubjects.map(s=>pill('subjects',s,s+' <small>'+m.grades.reduce((n,g)=>n+(mqLessons[g]?.[s]?.length||0),0)+'</small>',m.subjects.includes(s),!m.grades.some(g=>mqLessons[g]?.[s]?.length))).join('')}</div></fieldset>
 <div class="mk-preferences"><fieldset><legend>문제 유형</legend><div class="mk-pills">${['혼합','OX','4지선다'].map(k=>`<button aria-pressed="${k===m.kind}" onclick="maker.kind='${k}';render()">${k==='혼합'?'OX + 4지선다':k}</button>`).join('')}</div></fieldset>
 <label>문항 수 <input id="mk-count" type="number" min="1" step="1" value="${escapeHtml(m.count)}" oninput="maker.count=this.value;mkNote()"> <small>제공 ${cap}문항</small></label></div>
 <div class="mk-foot"><span id="mk-summary" role="status">${mkSummary()}</span><button class="mk-run" id="mk-make" onclick="mkMake()">문제 만들기 →</button></div></section>`;
}
function mkSummary(){
 const n=Number(maker.count),p=mkPools(),limit=p.reduce((a,x)=>a+x.items.length,0);
 if(!Number.isSafeInteger(n)||n<1)return '1 이상의 정수를 입력하세요.';
 if(n>limit)return '중복 없이 '+limit+'문항까지 만들 수 있어요. 과목을 더 고르거나 문항 수를 줄이세요.';
 return new Set(p.map(x=>x.subject)).size+'과목 · '+(maker.kind==='혼합'?'OX '+Math.ceil(n/2)+'개 + 4지선다 '+Math.floor(n/2)+'개':maker.kind+' '+n+'개')+(n<p.length?' · 일부 범위를 무작위로 선택해요.':'');
}
function mkNote(){document.getElementById('mk-summary').textContent=mkSummary()}
function mkPhrase(stem,value){
 return stem.replace(/_([이가을를은는]?)/,(_,particle,offset)=>{
  const last=value.slice(-1),code=last.charCodeAt(0)-44032;
  if(code<0||code>11171||!particle)return value+particle;
  const consonant=code%28!==0;
  if(particle==='이'&&stem.slice(offset+2).startsWith('다'))return value+(consonant?'이':'');
  const pair=['이가','을를','은는'].find(x=>x.includes(particle));
  return value+pair[consonant?0:1];
 });
}
function mkRow(entry,i,kind,right,slot){
 const {subject,grade,lesson}=entry;
 const ox=kind==='OX',label=grade+'학년 '+subject;
 let row;
 if(lesson.pair){
   const {unit,pair,apply}=lesson,[term,meaning,example]=pair;
   const options=cqShuffle(unit.filter(x=>x!==pair).map(x=>x[0]).filter(x=>!['이촌 향도/도시화','수출/생산/기업','가계/소비','인구 분포/인구 밀도','기후/고산 기후','국민 주권/직접 선거','경제 성장/생산','저출생/고령화'].some(g=>g.split('/').includes(term)&&g.split('/').includes(x)))).slice(0,3);
   const word=right?term:options[0];
   let text,explanation;
   if(subject==='영어'){
     const fill=w=>example.replace('___',(_,at)=>!at||example[at-1]==='“'?w[0].toUpperCase()+w.slice(1):w);
     text=apply?(ox?'다음 문장에서 ‘'+word+'’의 쓰임은 문맥에 맞다. '+fill(word):'빈칸에 가장 알맞은 말은? '+example)
       :(ox?'‘'+meaning+'’에 해당하는 영어 표현은 ‘'+word+'’이다.':'‘'+meaning+'’에 해당하는 영어 표현은?');
     explanation=term+' · '+meaning+' — '+fill(term);
   }else{
     const clue=apply?example:meaning;
     text=ox?'‘'+clue+'’에 해당하는 말은 ‘'+word+'’이다.':'‘'+clue+'’에 해당하는 말은?';
     if(apply&&subject==='사회')text=example+(ox?' 이 사례에 해당하는 개념은 ‘'+word+'’이다.':' 이 사례에 해당하는 개념은?');
     explanation=term+' · '+meaning+(apply?'':'. '+example);
   }
   options.splice(slot,0,term);
   row=mqItem([kind,text,...(ox?['O','X','','']:options),ox?(right?1:2):slot+1,explanation,'본 문제'],label+' · '+(i+1)+'번');
 }else{
   const [code,stem,key,b,c,d,why]=lesson,opts=cqShuffle([b,c,d]);
   const question=ox?mkPhrase(stem,right?key:opts[0]):'빈칸에 알맞은 것은? '+stem.replace('_','(　　 )');
   opts.splice(slot,0,key);
   row=mqItem([kind,question,...(ox?['O','X','','']:opts),ox?(right?1:2):slot+1,(ox&&!right?mkPhrase(stem,key)+' ':'')+why,'본 문제'],label+' · '+(i+1)+'번');
 }
 row.subject=subject;row.grade=grade;return row;
}
function mkMake(){
 const m=maker,n=Number(m.count),pools=mkPools(),limit=pools.reduce((a,x)=>a+x.items.length,0);
 if(!Number.isSafeInteger(n)||n<1||n>limit)return showToast(mkSummary(),'warning');
 for(const g of pools){
   if(g.subject==='수학'){
     // 수치만 바뀐 같은 유형은 다른 유형이 한 번씩 나온 뒤에 사용한다.
     const groups=new Map();
     for(const item of cqShuffle(g.items)){
       const key=item.pair||item[1].replace(/[0-9.]+/g,'#').replace(/[사오육팔]각/g,'N각');
       if(!groups.has(key))groups.set(key,[]);
       groups.get(key).push(item);
     }
     const ordered=[];
     while(ordered.length<g.items.length){
       for(const group of cqShuffle([...groups.values()]))if(group.length)ordered.push(group.pop());
     }
     g.index=0;g.items=ordered;continue;
   }
   // 같은 개념의 뜻과 사례는 서로 다른 회차에 뽑는다.
   const first=[],next=[];
   for(const item of g.items){
     if(!item.pair)first.push(item);
     else if(!item.apply){
       const apply=Math.random()<.5;
       first.push({...item,apply});next.push({...item,apply:!apply});
     }
   }
   const initial=cqShuffle(first),extra=cqShuffle(next);
   if(extra.length>1&&initial.at(-1)?.pair===extra[0].pair)extra.push(extra.shift());
   g.items=initial.concat(extra);
   g.index=0;
 }
 const picks=[];
 while(picks.length<n)for(const g of cqShuffle(pools)){
   if(picks.length<n&&g.index<g.items.length)picks.push({grade:g.grade,subject:g.subject,lesson:g.items[g.index++]});
 }
 const truth=cqShuffle(Array.from({length:m.kind==='혼합'?Math.ceil(n/2):n},(_,i)=>i%2===0)),invert=Math.random()<.5;
 const order=cqShuffle([0,1,2,3]);let f=0;
 const rows=picks.map((v,i)=>{
   const kind=cqKind(m,i);
   return mkRow(v,i,kind,kind==='OX'?(truth.pop()!==invert):true,kind==='OX'?0:order[f++%4]);
 });
 const tags=mkTags(rows);
 const title=mkBankTitle(tags,n);
 mqReview={rows,title,quizTags:tags,manual:false,source:mqSource(),filter:'all',page:0,edit:-1,fromBank:true};
 mqRefresh();
}
function mkBankTitle(tags,n){
 return tags.grade+' '+(tags.categories.length===mqSubjects.length?'전 과목':tags.categories.join('·'))+' · '+n+'문항';
}
function mkTags(rows){
 return {grade:[...new Set(rows.map(r=>r.grade))].sort().map(v=>v+'학년').join(' · '),categories:mqSubjects.filter(s=>rows.some(r=>r.subject===s))};
}
function cqBanner(p){
 return p.fromBank?`<article class="cq-info"><strong>무브앤퀴즈 제공 문제 · ${p.rows.length}문항</strong><p>${escapeHtml(p.quizTags.categories.map(s=>s+' '+p.rows.filter(r=>r.use&&r.subject===s).length+'개').join(' · '))} · 수업에서 배운 범위와 정답을 확인해 주세요.</p></article>`:'';
}

function mkSize(){return maker.groups.reduce((n,g)=>n+g.questions.length,0)}
function mkCollect(){return state.route==='creator'&&maker.collect}
function mkReviewQuiz(q,source){
 mqStart(q.questions.map((v,i)=>mqItem(mqRow(v),(i+1)+'번')),q.title||'작성 중인 문제');
 mqReview.quizTags={grade:q.grade,categories:q.categories};mqReview.origin=source;mqRefresh();
}
function mkAdd(p,rows,list,more=false){
 const seen=new Set(maker.groups.flatMap(g=>g.questions.map(x=>mqKey(x.question))));
 const keep=[],picked=[];
 list.forEach((q,i)=>{
   const key=mqKey(q.question);
   if(seen.has(key))return;
   seen.add(key);keep.push(q);picked.push(rows[i]);
 });
 if(!keep.length){showToast('이미 모은 질문이에요. 다른 문항을 추가하세요.','warning');return false}
 const source=p.origin||({ai:'Gemini',files:'파일',bank:'무브앤퀴즈'})[maker.page]||'선택 문항';
 maker.groups.push({source,title:p.title,questions:keep,tags:p.fromBank?mkTags(picked):p.quizTags||{grade:p.assist?.grade,categories:p.assist?.parsed?[p.assist.parsed.subject]:[]}});
 mqReview=null;if(!more)mkGo('mix');
 showToast(keep.length+'문항을 모았어요.'+(keep.length<list.length?' 같은 질문 '+(list.length-keep.length)+'개는 제외했어요.':''),'success');
 return true;
}
function mkMix(){
 const c=state.creator,n=mkSize(),h=escapeHtml;
 return `<section class="mk-box"><h3>어디에서 문제를 가져올까요?</h3>
 <p>문제를 직접 쓰거나 원하는 문항을 골라 ‘모은 문제에 추가’를 누르세요. 같은 질문은 한 번만 담아요.</p>
 <div class="mk-sources">${['bank','ai','files','manual'].map(k=>`<button onclick="mkGo('${k}',true)" data-source="${k}">${mkIcon(k)}${mqMethods[k][0]} ＋</button>`).join('')}</div>
 <div class="mk-inline">
 <select id="mk-saved" aria-label="이 기기 퀴즈 선택"><option value="">이 기기 보관함에서 선택</option>${state.quizzes.map((q,i)=>`<option value="${i}">${h(q.title)} (${q.questions.length}문항)</option>`).join('')}</select>
 <button class="mk-alt" onclick="mkFromShelf()">문항 고르기</button>
 ${c.draftQuestions.length?`<button class="mk-alt" onclick="maker.collect=true;mkReviewQuiz(draftRecord(),'편집기')">편집 중인 ${c.draftQuestions.length}문항에서 고르기</button>`:''}</div></section>
 <section class="mk-box"><h3>모은 문제 <span>${n}문항</span></h3>
 ${n?maker.groups.map((g,i)=>`<div class="mk-part"><b>${h(g.source)}</b><span>${h(g.title)}</span><strong>${g.questions.length}문항</strong><button aria-label="${i+1}번째 묶음 빼기" onclick="maker.groups.splice(${i},1);render()">빼기</button></div>`).join(''):'<p>아직 모은 문제가 없어요. 예를 들어 웹앱 수학 5문항과 Gemini 상식 5문항을 더해 보세요.</p>'}
 <div class="mk-foot"><label><input type="checkbox" ${maker.shuffle?'checked':''} onchange="maker.shuffle=this.checked"> 순서 섞기</label>
 <button class="mk-run" ${n?'':'disabled'} onclick="mkFinish()">${n}문항으로 새 퀴즈 만들기 →</button></div>
 <p>원본은 그대로 두고 새 퀴즈로 편집해요. 모은 문제는 새로고침하면 사라져요.</p></section>`;
}
function mkFromShelf(){
 const value=document.getElementById('mk-saved').value;
 if(value==='')return showToast('먼저 퀴즈를 선택하세요.');
 maker.collect=true;mkReviewQuiz(state.quizzes[Number(value)],'이 기기');
}
function mkFinish(){
 if(!mkSize())return;
 if(MnDrive.isBusy())return showToast('저장 작업이 끝난 뒤 다시 시도하세요.');
 if(!replaceDraftOK())return;
 const groups=maker.groups,uniq=arr=>[...new Set(arr.filter(Boolean))];
 const items=groups.flatMap(g=>g.questions);
 const mixed=maker.shuffle?cqShuffle(items):items;
 if(maker.shuffle&&mixed.length>1&&mixed.every((v,i)=>v===items[i]))mixed.push(mixed.shift());
 const token=++mqSerial;
 const grades=uniq(groups.flatMap(g=>(g.tags.grade||'').replace(/^초등학교\s*/,'').split(' · ')));
 const categories=uniq(groups.flatMap(g=>g.tags.categories||[]));
 mqSetTags({grade:grades.join(' · '),categories});
 Object.assign(state.creator,{title:'모아 만든 퀴즈 · '+items.length+'문항',editingQuizId:null,mainMode:'manual',draftQuestions:mixed.map((q,i)=>({...q,id:'mix_'+Date.now()+'_'+token+'_'+i,options:q.options.slice()}))});
 maker.groups=[];mkGo('edit');showToast('새 퀴즈가 준비됐어요. 확인한 뒤 저장하세요.','success');
}


// 모으기에서 쓰는 문항은 일반 편집기의 퀴즈와 분리한다.
function mkWrite(){
 const d=maker.writing??={kind:'OX',question:'',options:['','','',''],answers:{},explanation:'',stage:'본 문제'};
 const h=escapeHtml,ox=d.kind==='OX';
 const toggle=(key,value)=>`<button type="button" aria-pressed="${d[key]===value}" onclick="maker.writing.${key}='${value}';render()">${value}</button>`;
 return `<section class="mk-box mk-write">
 <h3>직접 쓴 문제를 모으세요</h3><p>기존에 편집하던 퀴즈는 그대로 유지돼요.</p>
 <div class="mk-inline">
 <fieldset><legend>문제 유형</legend><div class="mk-pills">${toggle('kind','OX')}${toggle('kind','4지선다')}</div></fieldset>
 <fieldset><legend>단계</legend><div class="mk-pills">${toggle('stage','본 문제')}${toggle('stage','패자부활전')}</div></fieldset></div>
 <label>질문<textarea rows="2" oninput="maker.writing.question=this.value" placeholder="${ox?'참이나 거짓으로 답할 수 있는 문장을 적으세요.':'질문과 보기 네 개를 입력하세요.'}">${h(d.question)}</textarea></label>
 ${ox?'':`<div class="mk-answers">${d.options.map((v,i)=>`<label>보기 ${i+1}<input type="text" value="${h(v)}" oninput="maker.writing.options[${i}]=this.value"></label>`).join('')}</div>`}
 <fieldset><legend>정답</legend><div class="mk-pills">${(ox?['O','X']:['1번','2번','3번','4번']).map((v,i)=>`<button type="button" aria-pressed="${d.answers[d.kind]===i+1}" onclick="maker.writing.answers[maker.writing.kind]=${i+1};render()">${v}</button>`).join('')}</div></fieldset>
 <label>해설 (선택)<textarea rows="2" oninput="maker.writing.explanation=this.value">${h(d.explanation)}</textarea></label>
 <p role="alert" tabindex="-1" id="mk-write-warning"></p>
 <div class="mk-foot"><button class="mk-run" onclick="mkAddWritten()">모은 문제에 추가</button>
 <button class="mk-alt" onclick="mkAddWritten(true)">추가하고 계속 작성</button></div></section>`;
}
function mkAddWritten(more=false){
 const d=maker.writing;
 if(!d||!mkCollect()||maker.page!=='manual')return;
 const row=mqItem([d.kind,d.question,...(d.kind==='OX'?['O','X','','']:d.options),d.answers[d.kind],d.explanation,d.stage],'직접 작성','manual_mix');
 const {q,errors}=mqInspect(row);
 const warning=document.getElementById('mk-write-warning');
 if(errors.length){
   warning.textContent=errors[0];warning.focus();return;
 }
 if(!mkAdd({origin:'직접 작성',title:q.question},[row],[q],more))return;
 maker.writing=null;
 if(more){
   maker.writing={kind:d.kind,question:'',options:['','','',''],answers:{},explanation:'',stage:d.stage};
   mkGo('manual',true);document.querySelector('.mk-write textarea')?.focus({preventScroll:true});
 }
}
