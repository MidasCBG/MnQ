function renderHomeScreen(){
 return `<section class="mq-landing" aria-labelledby="mq-welcome">
   <div class="mq-welcome-copy">
    <h1 id="mq-welcome">정답을 찾아<br><em>몸으로 답해요</em></h1>
    <p>전자칠판 카메라나 교사 PC에 연결한 웹캠 한 대로<br class="wide"> 우리 반 모두가 함께하는 OX·4지선다 퀴즈!</p>
    <p>화면에 답을 고를 구역이 나타나요. 바닥에 선을 긋거나 OX 표지판을 놓을 필요가 없어요. 학생용 기기도 필요 없어요.</p>
    <div class="mq-welcome-buttons">
     <button class="lesson-go" onclick="openLesson()" aria-haspopup="dialog">${mqIcon('play')}퀴즈 시작</button>
     <button onclick="mkReset();navigate('creator')">${mqIcon('edit')}퀴즈 만들기</button>
    </div>
   </div>
   <img src="./classroom.svg?v=1.4.3" alt="" width="520" height="390">
 </section>`;
}

function openLesson(id=state.selectedQuizId,drive=false){
 const dlg=document.getElementById('mq-start');
 if(dlg.open||MnDrive.isBusy())return showToast('진행 중인 작업을 마친 뒤 다시 시도해 주세요.','warning');
 const local=state.quizzes.map(q=>({id:q.id,title:q.isSample?q.title+' (예시)':q.title,count:q.questions.length}));
 const cloud=MnDrive.choices();
 const all=[...local,...cloud];
 if(!all.length){navigate('library');return}
 const options=(rows,name,offset)=>rows.length?`<optgroup label="${name}">${rows.map((q,i)=>`<option value="${offset+i}" ${q.id===id&&drive===(offset>0||!local.length)?'selected':''}>${escapeHtml(q.title)} · ${escapeHtml(String(q.count))}문항</option>`).join('')}</optgroup>`:'';
 dlg.innerHTML=`<form>
  <header><h2 id="lesson-title">수업 준비</h2><button type="button" onclick="this.closest('dialog').close()" aria-label="수업 준비 닫기">✕</button></header>
  <label for="lesson-quiz">퀴즈 선택</label>
  <select id="lesson-quiz" autofocus>${options(local,'이 기기',0)}${options(cloud,'Google 드라이브',local.length)}</select>
  ${MnCams.ui('prep')}
  <fieldset><legend>진행 방식</legend>
   <div class="lesson-modes">
    <label><input type="radio" name="mode" value="normal" checked><b>일반 퀴즈</b><small>모두 끝까지 참여해요.</small></label>
    <label><input type="radio" name="mode" value="survival"><b>생존전</b><small>맞힌 학생만 남아요.</small></label>
   </div>
   <div id="lesson-enroll" hidden>
    <label>참여 인원 <input id="mq-total" type="number" inputmode="numeric" min="1" max="39" required disabled placeholder="1~39"> 명</label>
    <p>인식 인원과 일치해야 판정해요. 탈락한 학생은 화면 밖에서 기다리다가 패자부활전에 돌아와요.</p>
   </div>
  </fieldset>
  <details class="lesson-board"><summary>전자칠판에 별도 화면 띄우기</summary>
   <p>화면을 확장할 때만 새 창을 전자칠판으로 옮기세요. 교사용 창에는 정답이 표시돼요.</p>
   <button type="button" class="student-launch">${mqIcon('board')}${mqLabel.student}</button>
   <p role="status"></p>
  </details>
  <p>카메라 사용을 허용하면 사람 인식 프로그램을 자동으로 받아요. 영상은 이 기기에서만 처리해요.</p>
  <button type="submit" class="lesson-go">${mqIcon('play')}수업 시작</button>
 </form>`;
 const form=dlg.querySelector('form'),enroll=form.querySelector('#lesson-enroll'),total=form.querySelector('#mq-total');
 form.onchange=()=>{
   total.disabled=enroll.hidden=form.elements.mode.value!=='survival';
 };
 form.querySelector('.student-launch').onclick=()=>{
   openStudentWindow();
   form.querySelector('.lesson-board [role=status]').textContent=hasStudentWindow()?'전자칠판용 창을 열었어요.':'팝업을 허용한 뒤 다시 눌러 주세요.';
 };
 form.onsubmit=e=>{
   e.preventDefault();
   const idx=Number(form.querySelector('#lesson-quiz').value),chosen=all[idx];
   const count=total.disabled?0:total.valueAsNumber;
   if(!chosen||(!total.disabled&&(!Number.isInteger(count)||count<1||count>39)))return;
   dlg.close();
   if(idx<local.length)return startGameSession(chosen.id,count);
   const i=MnDrive.choices().findIndex(q=>q.id===chosen.id);
   if(i<0||MnDrive.isBusy())return showToast('보관함에서 드라이브 연결과 퀴즈 목록을 확인하세요.','warning');
   if(state.route!=='library')navigate('library');
   MnDrive.open(i,true,count);
 };
 dlg.showModal();MnCams.mount();
}

    function renderLibraryScreen(){
      return `<div class="page-shell mq-shelf-wrap">
        <div class="mq-shelf-head"><h2>${mqLabel.library}</h2><button class="mq-go" onclick="newDraft()">+ 새 퀴즈 만들기</button></div>
        ${mqOpenPanel()}
        ${MnDrive.panel()}
      </div>`;
    }

function exportSavedExcel(id){
 const item=state.quizzes.find(q=>q.id===id);
 if(item)exportQuestionsToExcel(item.title,item.questions);
}
