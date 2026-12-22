    function updateDraftQuestionField(index, field, value) {
      const q = state.creator.draftQuestions[index];
      if (!q) return;
      if (field === 'question') q.question = value;
      else if (field === 'explanation') q.explanation = value;
      else if (field === 'stage') {
        q.stage = value;
        render();
      } else if (field === 'answerIndex') {
        q.answerIndex = Number(value);
        render();
      } else if (field.startsWith('option_')) {
        const optIdx = Number(field.split('_')[1]);
        q.options[optIdx] = value;
      }
    }

    function removeDraftQuestion(index) {
      state.creator.draftQuestions.splice(index, 1);
      render();
    }

    function insertDraftQuestionAt(insertIndex, type, stage = 'main') {
      const isRevival = stage === 'revival';
      const newItem = {
        id: 'manual_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        stage,
        type,
        question: isRevival ? '[패자부활전] 탈락한 친구들이 다시 도전할 수 있는 문제를 입력하세요.' : '새 문제를 여기에 입력하세요.',
        options: type === 'OX' ? ['O (그렇다)', 'X (아니다)'] : ['보기 1', '보기 2', '보기 3', '보기 4'],
        answerIndex: 0,
        explanation: ''
      };
      const targetIdx = Math.max(0, Math.min(state.creator.draftQuestions.length, insertIndex));
      mkReset('edit');state.creator.draftQuestions.splice(targetIdx, 0, newItem);
      if(state.creator.draftQuestions.length===1)mqScrollEdit();
      render();
      showToast(`${targetIdx + 1}번 위치에 ${isRevival ? '패자부활전' : '본 문제'} 문항이 추가되었습니다.`, 'info');
    }

    function addEmptyDraftQuestion(type, stage = 'main') {
      insertDraftQuestionAt(state.creator.draftQuestions.length, type, stage);
    }

    function editExistingQuizInCreator(quizId) {
      const target = state.quizzes.find(q => q.id === quizId);
      if(!target||!replaceDraftOK())return;
      state.creator.mainMode = 'manual';
      state.creator.editingQuizId = target.id;
      state.creator.title = target.title;
      mqSetTags(target);
      state.creator.draftQuestions = JSON.parse(JSON.stringify(target.questions)).map(q => ({
        stage: 'main',
        ...q
      }));
      mkReset('edit');navigate('creator');
      setTimeout(() => {
        document.getElementById('draft-questions-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
