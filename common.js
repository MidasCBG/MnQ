    // ==========================================
    // 3. 공통 유틸 & 토스트 알림
    // ==========================================
    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      if (!container) return;
      const colors = {
        info: 'bg-slate-900 text-white border-slate-700',
        success: 'bg-emerald-600 text-white border-emerald-500',
        warning: 'bg-amber-500 text-slate-950 border-amber-400',
        error: 'bg-rose-600 text-white border-rose-500'
      };
      const el = document.createElement('div');
      el.className = `pointer-events-auto px-4 py-3 rounded-2xl border shadow-xl text-xs sm:text-sm font-extrabold transition-all duration-300 ${colors[type] || colors.info}`;
      el.textContent = message;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        setTimeout(() => el.remove(), 300);
      }, 3200);
    }

    function navigate(route) {
      if(mnAssist&&route!=='creator'&&!mnLeave())return;
      if(mqReview&&route!=='creator'){
        if(mqDirty()&&!window.confirm('문항 형식 점검에서 수정한 내용을 버리고 이동할까요?'))return;
        mqReview=null;
      }
      if ((state.route === 'play' || state.route === 'settings') && route !== state.route) {
        stopCameraAndTimers();state.game.survival=null;state.game.roundResult=null;state.game.hold='';
      }
      if(route!=='play')MnDrive.endPlay();
      if(route==='library')MnDrive.init();
      if(route!=='creator')mkReset();
      state.route = route;
      render();
      if (route === 'settings' && state.settingsTab === 'camera') {
        setTimeout(() => initSettingsCameraPreview(), 60);
      }
    }

    function switchSettingsTab(tab) {
      if (state.settingsTab === 'camera' && tab !== 'camera') {
        stopCameraAndTimers();
      }
      state.settingsTab = tab;
      render();
      if (tab === 'camera') {
        setTimeout(() => initSettingsCameraPreview(), 60);
      }
    }



function replaceDraftOK(){
  return !mqDirtyEditor() || window.confirm('편집기에 있는 문항을 새 내용으로 바꿀까요? 저장하지 않은 변경은 사라집니다.');
}
function newDraft(){
  if(!replaceDraftOK())return;
  mkReset();mqClearDraft();state.creator.mainMode='manual';
  navigate('creator');
}
