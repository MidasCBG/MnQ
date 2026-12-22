    function toggleCreatorFormat(fmt) {
      const idx = state.creator.selectedFormats.indexOf(fmt);
      if (idx >= 0) {
        state.creator.selectedFormats.splice(idx, 1);
      } else {
        state.creator.selectedFormats.push(fmt);
      }
      render();
    }

    function validatePracticeSettings() {
      const c = state.creator;
      if (!c.selectedFormats.length) {
        showToast('상위 설정에서 문제 유형(OX 퀴즈 또는 4지선다)을 1개 이상 선택해 주세요.', 'warning');
        return false;
      }
      return true;
    }

async function handleMaterialFileSelect(e){
  const file=e.target.files?.[0]; e.target.value='';
  if(!file)return;
  if(!/\.txt$/i.test(file.name)||file.size>1024*1024)return showToast('1MB 이하 UTF-8 텍스트 파일을 선택하세요.','warning');
  try {
    const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    if(!e.target.isConnected)return;
    if(state.creator.materialText && !window.confirm('입력한 지문을 파일 내용으로 바꿀까요?'))return;
    Object.assign(state.creator,{materialFileName:file.name,materialText:text});render();
  }catch{showToast('텍스트 파일을 읽을 수 없습니다. 내용을 붙여 넣어 주세요.','error')}
}
function makeTextDraft(){
  const c=state.creator;
  if(!validatePracticeSettings())return;
  if(!Number.isSafeInteger(Number(c.questionCount))||Number(c.questionCount)<1)return showToast('희망 문항 수를 1 이상의 정수로 입력하세요.','warning');
  const sentences=[...new Set(c.materialText.split(/[.!?\n]+/).map(s=>s.trim()).filter(Boolean))];
  if(!sentences.length)return showToast('먼저 지문을 입력하세요.','warning');
  if(!replaceDraftOK())return;
  c.draftQuestions=sentences.slice(0,Number(c.questionCount)).map((text,i)=>{
    const type=c.selectedFormats[i%c.selectedFormats.length];
    return {id:'text_'+Date.now()+'_'+i,stage:'main',type,question:text,
      options:type==='OX'?['O (그렇다)','X (아니다)']:['','','',''],answerIndex:0,explanation:''};
  });
  mkReset('edit');mqSetTags();c.title=c.materialFileName||'지문 편집 초안';c.editingQuizId=null;
  render();document.getElementById('draft-questions-section')?.scrollIntoView({block:'start'});
  showToast('요청 '+c.questionCount+'문항 중 '+c.draftQuestions.length+'문항을 작성했습니다. 보기와 정답을 직접 확인해 주세요.','warning');
}
