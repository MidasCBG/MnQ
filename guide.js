const facePrivacy='이 기기에서 얼굴과 상체의 위치로 어느 구역에 있는지 확인해요. 누구인지 식별하지 않으며, 영상과 얼굴 정보는 저장하거나 외부로 보내지 않아요.';
// 버튼 이름과 설명을 한 곳에서 관리한다. 화면 흐름이 바뀌면 해당 탭의 절차와 화면 예시도 함께 수정한다.
const mqLabel=Object.freeze({
 device:'이 기기',connect:'Google 계정으로 연결',copy:'새 퀴즈로 저장',saveDrive:'Google 드라이브',update:'변경 내용 저장',first:'새 퀴즈 저장',
 openQuiz:'무브앤퀴즈 파일 열기',openExcel:'엑셀 파일 열기',quizFile:'무브앤퀴즈 파일 (.json)',excelFile:'엑셀 파일 (.xlsx)',
 rename:'이름 변경',trash:'휴지통으로 이동',play:'수업 준비',edit:'문항 편집',backup:'보관함 전체 백업·복원',
 create:'퀴즈 만들기',library:'퀴즈 보관함',present:'문제 제시',reveal:'정답 공개',next:'다음 문제',check:'문항 형식 점검',
 ai:'Google Gemini로 AI 문제 출제',aiReview:'Gemini로 내용 검토',bank:'웹앱 자료로 만들기',student:'전자칠판용 창 열기',camera:'카메라·구역 인식',sheet:'엑셀 문항 점검하기'
});
const MnGuide=(()=>{
 const L=mqLabel;
 const topics=[
 ['home','시작하기','교실에서 처음 사용하는 날',[
  ['교실 준비','전자칠판 카메라 또는 교사 PC에 연결한 웹캠으로 학생들이 보이도록 맞추세요. 수업 준비의 ‘카메라 선택’에서 전자칠판 카메라를 고르세요. 이름이 보이지 않으면 ‘목록 확인’을 누르고 카메라 사용을 허용하세요. 화면에 구역이 표시돼 바닥 표시와 학생용 기기가 필요 없어요.'],
  ['퀴즈 시작','홈에서 ‘퀴즈 시작’을 누르고 퀴즈를 고르세요. 처음에는 기본 상식 퀴즈를 사용할 수 있어요. 일반 퀴즈는 끝까지 모두 참여하고 생존전은 정답을 맞힌 학생만 남아요.','practice','수업 준비 창에서 퀴즈와 진행 방식 선택'],
  ['내 문제로 시작하기',L.create+'에서 문제를 작성해 저장하세요. 이미 만든 문제가 있다면 '+L.library+'에서 '+L.play+'를 누르세요.'],
  ['전자칠판에 띄우기','화면을 하나만 쓰거나 복제 중이면 바로 퀴즈를 시작하세요. 화면 확장으로 연결했다면 수업 준비에서 ‘전자칠판에 별도 화면 띄우기’를 펼쳐 ‘'+L.student+'’를 누르고 새 창을 전자칠판으로 옮기세요. 퀴즈를 시작하면 원래 창에는 교사용 정답이 보이니 학생에게 보이지 않도록 주의하세요.','board','화면을 확장할 때 쓰는 전자칠판용 창 열기 버튼']]],
 ['library','보관함','저장한 퀴즈 찾기',[
  ['저장 위치 선택','연결 후에는 Google 드라이브와 '+L.device+'를 전환할 수 있어요. 이 기기 자료는 같은 브라우저에만 남습니다. 다른 기기로 옮기려면 퀴즈 옆의 ‘드라이브에 복사’를 누르세요.','location','Google 드라이브와 이 기기 보관함 선택'],
  ['찾고 열기','제목·학년·과목으로 검색하세요. 일치하는 퀴즈 오른쪽에서 '+L.edit+' 또는 '+L.play+'를 선택하세요.','shelf','검색창 아래 퀴즈 목록에서 문항 편집과 수업 준비을 고르는 위치'],
  ['이름 변경과 휴지통','퀴즈 옆의 '+L.rename+' 또는 '+L.trash+'을 선택하세요. 드라이브 퀴즈는 Google 드라이브 휴지통에서 복원한 뒤 새로고침하세요. 이 기기 퀴즈는 보관함 아래의 이 기기 휴지통에서 복원하세요.'],
  ['파일에서 퀴즈 열기',L.openQuiz+' 또는 '+L.openExcel+'를 누르세요. 보관함과 퀴즈 만들기에서 모두 열 수 있어요. 여러 퀴즈가 들어 있으면 열 퀴즈를 고르세요. 파일을 열어도 보관함은 바뀌지 않아요.','files','무브앤퀴즈 파일과 엑셀 파일을 구분해 여는 버튼'],
  [L.backup,'이 기기 목록 아래에서 펼치세요. 여러 퀴즈를 한꺼번에 옮길 때 사용해요. 수업 설정과 저장 전 문항은 제외돼요.']]],
 ['drive','저장·연결','학교와 집에서 이어서 편집하기',[
  [L.connect,'퀴즈 보관함 상단에서 ‘Google 계정으로 연결’을 누르세요. 계정을 선택하고 파일 접근을 허용하세요. 내 드라이브에 비공개 무브앤퀴즈 폴더가 생겨요. 공용 PC에서는 이용 후 연결을 종료하고 Google에서도 로그아웃하세요.','login','보관함의 내 Google 드라이브에서 연결하는 버튼'],
  ['저장 위치 선택',L.saveDrive+'는 같은 계정으로 다른 기기에서도 열 수 있어요. '+L.device+'는 현재 브라우저에서만 열려요. 처음에는 위치를 고르고 ‘'+L.first+'’을 누르세요. 다른 위치에 저장할 때는 ‘복사’로 표시돼요.','save','보관함에 저장할 위치와 파일로 다운로드하는 영역'],
  ['원본을 유지하려면','저장한 퀴즈를 열고 ‘'+L.copy+'’을 눌러 새 제목을 적고 ‘사본 저장’을 누르세요. ‘'+L.update+'’을 누르면 원본이 바뀌어요. 다른 위치로 복사한 두 퀴즈는 자동으로 동기화되지 않아요.','copy','드라이브에서 변경 내용 저장 옆의 새 퀴즈로 저장 버튼'],
  ['파일로 다운로드',L.quizFile+'은 제목·학년·과목까지 그대로 전달할 때, '+L.excelFile+'은 여러 문항을 표에서 수정할 때 사용하세요. 두 파일 모두 정답과 해설이 들어 있으니 학생에게 공유할 때 주의하세요. 다운로드해도 보관함은 바뀌지 않아요.','download','무브앤퀴즈 파일과 엑셀 파일 다운로드 버튼']]],
 ['creator','퀴즈 만들기','방법을 고르고 문제를 준비하세요',[
  ['무브앤퀴즈 제공 문제','‘'+L.bank+'’에서 학년과 과목, 유형, 문항 수를 고르고 ‘문제 만들기’를 누르세요. 예시처럼 수학과 과학을 고르면 8문항 중 4문항씩 뽑아요. ‘전체 과목’을 누르면 개별 선택이 풀려요.','bank','6학년 수학과 과학을 선택하고 8문항을 만드는 화면'],
  ['과목별 문항 수','과목 옆 숫자는 제공하는 문항 수예요. 9과목에서 20문항을 뽑으면 과목마다 2~3문항이 나와요. 문항이 먼저 떨어진 과목은 건너뛰고, 점검 화면에서 선택한 문항 수를 과목별로 보여 줘요.'],
  ['여러 곳에서 가져오려면','‘문제 모아 섞기’를 선택하세요. 여기서 ‘직접 작성’을 누르면 문제를 바로 써서 더할 수 있어요. 자세한 순서는 사용법의 ‘모아 섞기’ 탭에서 확인하세요.','menu','퀴즈 만들기에서 문제 모아 섞기 카드의 위치'],
  ['직접 작성','+ 본 문제(OX) 또는 + 본 문제(4지선다)를 누르고 정답을 지정하세요. ‘지문으로 초안 만들기’에서는 문장을 편집용 초안으로 바꿀 수 있어요.','manual','OX, 4지선다, 패자부활전 문항 추가 버튼'],
  ['파일 열기','저장한 퀴즈와 엑셀 파일을 다시 열거나 엑셀 표준 양식을 받으세요. 다른 방법을 고를 때는 ‘만들기 방법’을 누르세요.'],
  [L.check,'이 기기에서 빈칸, 중복 보기, 정답 번호 범위를 바로 확인해요. 사실관계와 해설은 직접 확인하거나 ‘'+L.aiReview+'’를 이용하세요.','check','문항 형식 점검과 Gemini로 내용 검토의 차이']]],

 ['mix','모아 섞기','직접 쓴 문제와 다른 문제를 한 퀴즈로 만들기',[
  ['바로 써서 더하기','‘문제 모아 섞기’에서 ‘직접 작성’을 누르세요. 질문과 정답을 입력하고 ‘모은 문제에 추가’를 누르세요. 여러 문제를 쓰려면 ‘추가하고 계속 작성’을 이용하세요.','write','직접 작성에서 정답을 고르고 모은 문제에 추가하는 위치'],
  ['편집기에서 시작하기','‘퀴즈 만들기’에서 ‘직접 작성’을 선택하고 문제와 정답을 입력하세요. 편집기 위쪽의 ‘문제 모아 섞기’를 누르세요. 드라이브에 저장한 퀴즈라면 보관함에서 ‘문항 편집’으로 먼저 여세요.','editor','문항 편집 제목 옆의 문제 모아 섞기 버튼'],
  ['내가 쓴 문제 가져오기','‘편집 중인 1문항에서 고르기’를 누르세요. 숫자는 작성한 문항 수에 따라 달라져요. 이 버튼은 편집기에 문항이 있을 때만 보여요. 이 기기의 퀴즈는 바로 옆 목록에서 고를 수 있어요.','mix','보관함 목록 옆 편집 중인 1문항에서 고르기 버튼'],
  ['쓸 문제만 고르기','포함할 문항만 체크하고 ‘모은 문제에 추가’를 누르세요. 같은 질문은 한 번만 담아요.','add','문항 포함 체크와 모은 문제에 추가 버튼'],
  ['다른 문제 더하기','다시 모으기 화면에서 무브앤퀴즈 제공 문제, Gemini, 파일 열기 또는 직접 작성을 선택하세요. 원하는 문항을 골라 앞 단계처럼 추가하세요.','other','문제를 가져오거나 직접 작성하는 네 버튼'],
  ['모은 문제로 새 퀴즈 만들기','출처별 문항 수를 확인하세요. 예시에서는 직접 쓴 1문항에 수학·과학 8문항을 더했어요. ‘순서 섞기’를 끄면 담은 순서가 유지돼요. 새 퀴즈를 만든 뒤 제목을 적고 저장하세요.','finish','모은 문제 9문항과 순서 섞기 및 새 퀴즈 만들기 버튼'],
  ['초안도 남겨 두려면','새 퀴즈를 만들면 편집기 내용이 바뀝니다. 안 담은 문항까지 보관하려면 먼저 원래 퀴즈를 저장하세요. 새로고침하면 모은 문제는 사라져요.']]],
 ['excel','엑셀·점검','여러 문항을 한꺼번에 가져오기',[
  [L.openExcel,'문항이 있는 시트가 하나이고 형식이 맞으면 바로 열려요. 오류가 있거나 시트가 여러 개라면 점검 화면에서 확인하세요. 제목은 파일 이름을 사용해요. 학년과 과목은 직접 입력하세요.','files','파일에서 퀴즈 열기 영역의 엑셀 파일 열기'],
  ['양식 받기','‘퀴즈 만들기’에서 ‘파일 열기’를 고르고 엑셀 표준 양식을 받으세요. 첫 줄의 항목은 그대로 두고 한 줄에 한 문항씩 적습니다.'],
  ['정답번호 입력','OX는 O가 1번, X가 2번이에요. 4지선다는 보기 네 개를 쓰고 1~4 중 하나를 적으세요.'],
  [L.sheet,'‘수정 필요’로 표시된 문항 옆의 ‘수정’을 누르세요. 예시에서는 OX 문항의 정답번호를 4로 입력해 오류가 났어요.','problem','정답번호를 잘못 적은 OX 문항의 수정 버튼'],
  ['오류 고치기','예시에서 자석의 같은 극끼리는 서로 밀어내므로 정답은 O예요. 정답번호를 1로 고친 뒤 ‘수정 후 다시 점검’을 누르세요.','correct','정답번호 입력란 아래 수정 후 다시 점검 버튼'],
  ['점검한 문항 가져오기','처음이라면 ‘편집기에 반영’을 누르세요. 작성 중인 문제가 있다면 ‘기존 문항 뒤에 추가’ 또는 ‘기존 문항 교체’를 고른 뒤 저장하세요.']]],
 ['ai','AI 활용','새 문제 출제와 기존 문항 검토',[
  [L.ai,'‘퀴즈 만들기’나 ‘문제 모아 섞기’에서 ‘Gemini로 만들기’를 누르면 출제 조건이 바로 열려요. ‘전체’ 또는 원하는 학년을 여러 개 고르세요. 희망 문항 수는 선택한 학년을 합친 수예요.','ai','학년 버튼과 희망 문항 수, 문제 유형, 주제 입력 예시'],
  ['혼합 문항 수 맞추기','총 10문항에서 ‘혼합’을 고르고 OX에 8을 쓰면 4지선다는 2가 돼요. 반대로 입력해도 돼요. 주제에 적은 조건은 자동으로 인식하므로 아래 요약을 확인하세요. 직접 바꾼 설정을 우선해요.','split','총 10문항을 OX 8문항과 4지선다 2문항으로 나누는 화면'],
  [L.aiReview,'편집기에서 이 버튼을 누른 뒤 문항을 선택하세요. Gemini에 정답과 해설이 맞는지, 학년에 적합한지 물어볼 수 있어요. 수정안은 원문과 비교한 뒤 선택해서 반영해요.','check','편집기에서 Gemini로 내용 검토 버튼을 찾는 위치'],
  ['Gemini에 요청하기','학생 정보를 빼고 ‘복사하고 Gemini 열기’를 누르세요. Gemini의 새 채팅에 붙여넣고 전송하세요. 드라이브 연결만으로 요청이 전송되지는 않아요.','send','출제 조건 확인 후 복사하고 Gemini 열기를 누르는 위치'],
  ['답변 가져오기','Gemini에서 답변을 복사한 뒤 무브앤퀴즈로 돌아오세요. ‘답변을 여기에 붙여넣기’ 칸에 붙여넣으세요. 화면이 바뀌지 않으면 ‘답변 점검하기’를 누르세요. 정답과 해설을 확인하고 필요한 문항만 반영하세요.','reply','Gemini의 답변을 붙여넣는 칸과 답변 점검하기 버튼'],
  ['출제 자료 선택','PC나 드라이브 폴더를 자동으로 검색하지 않아요. 새 문제를 만들 때는 입력한 주제와 조건을 사용해요. 여러 묶음으로 만들 때는 중복을 줄이려고 앞서 만든 질문 일부도 포함해요. 검토할 때는 직접 선택한 문항과 정답, 해설을 담아요. ‘요청문 먼저 보기’에서 확인하세요.'],
  ['유형별 문항 수','예를 들어 OX로 10개, 4지선다로 5개라고 입력하면 출제 조건에서 총 15문항을 확인할 수 있어요.']]],
 ['settings','설정·카메라','수업 전에 화면과 인식 확인하기',[
  ['시간과 규칙','설정에서 화면 디자인, 문제 풀이 시간, 자동 넘김과 패자부활전 사용 여부를 정하세요. 설정은 이 브라우저에 남습니다.','tabs','수업 설정에서 카메라·구역 인식 탭 선택'],
  [L.camera,'‘카메라 선택’에서 장치를 고르고 ‘카메라 켜기’를 누르세요. 한쪽으로 움직여 보고 영상이 반대로 움직이면 ‘좌우 반전’을 한 번 누르세요. 이미 좌우가 바뀐 영상을 보내는 카메라는 ‘꺼짐’이 맞을 수 있어요. 이 브라우저에서 카메라 선택 항목별로 기억해요.','camera','카메라 선택 옆의 좌우 반전과 카메라 켜기'],
  ['여럿이 함께 점검하기','점검 인원에 실제 학생 수를 입력하세요. 인원수가 다르면 학생 간 간격을 넓히고 카메라 방향을 조절한 후 다시 점검하세요.'],
  ['머리 위 표시','파랑은 선택, 주황은 경계, 빨강은 구역 밖입니다. 회색은 잠시 인식을 놓친 상태예요. 인원과 위치를 확인하고 선생님이 최종 판정하세요.']]],
 ['play','수업 진행','문제 제시부터 정답 공개까지',[
  ['카메라 연결','이 브라우저는 마지막으로 연결한 카메라 선택을 기억해요. 퀴즈를 시작하고 카메라 사용을 허용하세요. 전자칠판용 창을 따로 열었다면 그 창에서 허용하세요. 사람 인식 프로그램을 자동으로 받고 첫 영상을 확인한 뒤에 문제 읽기가 시작돼요.'],
  ['영상은 어떻게 쓰나요?',facePrivacy+' 프로그램은 jsDelivr와 Google에서 받아요. 얼굴과 상체를 함께 확인하고 같은 학생은 한 명으로 셉니다.'],
  ['연결이 안 될 때','권한과 인터넷 연결을 확인하고 카메라 화면에서 ‘다시 시도’를 누르세요. 일반 퀴즈는 ‘교사 판정으로 시작’할 수도 있어요. 생존전에는 카메라가 필요해요.'],
  ['카메라 바꾸기','실물화상기가 보이면 교사 화면 위 ‘카메라 변경’에서 전자칠판 카메라를 고르세요. 새로 연결한 장치가 없으면 ‘새로고침’을 누르세요. 전환 중에는 시간이 멈추고 이전 영상의 판정은 지워져요. 전자칠판용 창도 교사 화면에서 바꿔요.','switch','수업 도중 카메라 변경과 좌우 반전 버튼의 위치'],
  ['좌우 반전','수업 준비나 수업 중 화면 위에서 ‘좌우 반전’을 누르세요. 전자칠판용 창에서도 바꿀 수 있어요. 영상과 머리 위 표시, 판정 위치가 함께 바뀌고 문제와 보기는 그대로예요. 풀이 중 바꾸면 이전 위치는 지워지므로 새 표시를 확인한 뒤 정답을 공개하세요.'],
  ['현재 인식 인원','화면 위의 현재 인식 인원을 실제 학생 수와 비교하세요. 서로 겹친 학생은 조금 떨어지고, 경계에 선 학생은 선택한 구역 안으로 이동해 주세요. 기본 인식으로 전환되면 얼굴이 잘 보이는지 확인하세요.'],
  ['화면에서 답 고르기','문제는 위에, 보기는 각 구역 가운데에 표시돼요. 4지선다는 원하는 보기 쪽으로 이동하세요. 가로 4칸과 2×2 배치는 오른쪽 위 설정에서 바꿀 수 있어요.','zones','수업 화면에 4개 보기를 두 줄로 표시한 예시'],
  [L.present,'학생들이 문제를 읽고 답에 해당하는 구역으로 이동하게 하세요. 시간이 더 필요하면 일시정지를 누르세요.','controls','교사 조작 리모컨의 문제 제시, 일시정지, 정답 공개, 다음 문제'],
  [L.reveal,'학생들의 선택과 실제 인원을 확인하세요. 자동 넘김을 껐다면 '+L.next+'를 눌러 진행하세요.'],
  ['생존전','수업 준비에서 ‘생존전’을 선택하고 참여 인원(1~39명)을 입력한 뒤 ‘수업 시작’을 누르세요. 인식 인원이 맞는지 확인하고 진행합니다. 탈락한 학생은 화면 밖에서 기다리다가 패자부활전에 참여합니다.','survival','수업 준비에서 생존전과 참여 인원을 설정하는 위치'],
  ['수업 마치기','‘퀴즈 종료’를 눌러 홈으로 돌아가세요. 공용 기기라면 보관함에서 드라이브 연결을 종료하세요.']]]
 ];
 // 화면 예시에는 시연용 데이터만 사용한다. 변경된 버튼은 같은 이름으로 다시 캡처한다.
 const sizes={"zones": [994, 426], "write": [948, 620], "split": [878, 172], "practice": [512, 612], "ai": [910, 372], "download": [356, 237], "camera": [708, 170], "reply": [474, 383], "copy": [543, 237], "survival": [464, 219], "controls": [567, 60], "mix": [948, 320], "check": [896, 85], "bank": [948, 586], "files": [948, 97], "login": [948, 162], "shelf": [900, 162], "correct": [906, 222], "editor": [948, 60], "other": [904, 139], "add": [948, 251], "location": [900, 105], "switch": [496, 53], "menu": [948, 482], "board": [464, 166], "tabs": [1162, 75], "send": [948, 557], "manual": [392, 49], "problem": [948, 235], "save": [896, 237], "finish": [948, 320]};
 const src=key=>'./guide-'+key+'.png?v=1.5.0';
 function preview(i,n,step){
   const [title,,key,alt]=step;
   if(!key)return '';
   const [width,height]=sizes[key];
   return `<button type="button" class="mq-shot" aria-label="${title} 화면 크게 보기" aria-haspopup="dialog" onclick="MnGuide.show(${i},${n})"><img src="${src(key)}" width="${width}" height="${height}" alt="${alt}" onerror="this.parentNode.hidden=true"><span><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10h8M10 6v8"/></svg>크게 보기</span></button>`;
 }
 function select(i,focus=true){
   const d=document.getElementById('mq-guide');
   const [,name,title,steps]=topics[i];
   d.querySelectorAll('[role=tab]').forEach((b,j)=>{
     b.setAttribute('aria-selected',String(j===i));b.tabIndex=i===j?0:-1;
     if(i===j&&focus)b.focus({preventScroll:true});
   });
   const panel=d.querySelector('[role=tabpanel]');
   panel.setAttribute('aria-labelledby','guide-tab-'+i);
   panel.innerHTML=`<div class="mq-lead"><h3>${title}</h3><small>예시 화면을 누르면 크게 볼 수 있어요.</small></div><ol>${steps.map((step,n)=>`<li class="${step[2]?'has-shot':''}"><span>${n+1}</span><div><strong>${step[0]}</strong><p>${step[1]}</p></div>${preview(i,n,step)}</li>`).join('')}</ol>`;
   d.scrollTop=0;panel.scrollTop=0;
 }
 function show(i,n){
   const viewer=document.getElementById('mq-viewer');
   const steps=topics[i][3].filter(s=>s[2]);
   let j=steps.indexOf(topics[i][3][n]);
   if(j<0)return;
   const area=viewer.querySelector('.view-area'),img=area.querySelector('img');
   const scale=viewer.querySelector('.view-scale');
   const zoom=on=>{
     area.classList.toggle('zoomed',on);
     scale.setAttribute('aria-pressed',String(on));
     scale.textContent=on?'화면에 맞추기':'더 확대';
     area.scrollTop=area.scrollLeft=0;
   };
   const slide=delta=>{
     j=(j+delta+steps.length)%steps.length;
     const [title,body,key,alt]=steps[j];
     viewer.querySelector('h2').textContent=title;
     viewer.querySelector('.view-count').textContent=(j+1)+' / '+steps.length;
     viewer.querySelector('p').textContent=body;
     img.alt=alt;img.src=src(key);
     img.style.setProperty('--detail-width',Math.max(760,sizes[key][0]*1.4)+'px');
     zoom(false);
   };
   viewer.querySelector('.view-prev').onclick=()=>slide(-1);
   viewer.querySelector('.view-next').onclick=()=>slide(1);
   scale.onclick=()=>zoom(!area.classList.contains('zoomed'));
   viewer.onkeydown=e=>{
     if(area.classList.contains('zoomed'))return;
     if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();slide(e.key==='ArrowLeft'?-1:1)}
   };
   slide(0);viewer.showModal();
 }
 function open(target){
   if(isStudentDisplayMode)return;
   const d=document.getElementById('mq-guide');
   let route=target||state.route;
   if(!target&&route==='creator'){
     if(mnAssist||mqReview?.assist||maker.page==='ai')route='ai';
     else if(maker.page==='mix'||maker.collect)route='mix';
     else if((mqReview&&!mqReview.fromBank)||maker.page==='files')route='excel';
   }
   const n=Math.max(0,topics.findIndex(x=>x[0]===route));
   d.querySelector('[role=tablist]').innerHTML=topics.map(([id,label],i)=>`<button role="tab" id="guide-tab-${i}" aria-controls="guide-panel" onclick="MnGuide.select(${i})">${label}</button>`).join('');
   d.onkeydown=e=>{
     if(e.target.getAttribute('role')!=='tab')return;
     const j=Number(e.target.id.split('-').pop()),len=topics.length;
     const next={ArrowLeft:(j+len-1)%len,ArrowRight:(j+1)%len,Home:0,End:len-1}[e.key];
     if(next!==undefined){e.preventDefault();select(next)}
   };
   if(!d.open)d.showModal();
   select(n);
 }
 return {open,select,show,topics,sizes};
})();
