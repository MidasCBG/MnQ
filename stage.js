    function evaluateParticipantZone(p, optionCount) {
      const margin = state.game.activeMarginRatio;
      const halfBound = state.game.boundaryWidthRatio / 2;

      if (p.x < margin || p.x > 1 - margin || p.y < margin || p.y > 1 - margin) {
        p.status = 'outside';
        p.choiceIndex = -1;
        p.choiceText = '영역 이탈!';
        return;
      }

      const activeSize = 1 - margin * 2;
      const relX = (p.x - margin) / activeSize;
      const relY = (p.y - margin) / activeSize;

      // 4지선다 2x2 사분면 배치 판정
      if (optionCount === 4 && state.game.choice4Layout === 'grid2x2') {
        const halfNorm = halfBound / activeSize;
        if (Math.abs(relX - 0.5) <= halfNorm || Math.abs(relY - 0.5) <= halfNorm) {
          p.status = 'boundary';
          p.choiceIndex = -1;
          p.choiceText = '경계선(미선택)';
          return;
        }
        const col = relX < 0.5 ? 0 : 1;
        const row = relY < 0.5 ? 0 : 1;
        const idx = row * 2 + col;
        p.status = 'selected';
        p.choiceIndex = idx;
        p.choiceText = `${idx + 1}번 선택`;
        return;
      }

      // 가로 분할 판정 (OX 2구역 또는 4지선다 가로 4구역)
      const zoneWidth = 1 / optionCount;
      for (let i = 1; i < optionCount; i++) {
        const boundaryPos = i * zoneWidth;
        if (Math.abs(relX - boundaryPos) <= halfBound / activeSize) {
          p.status = 'boundary';
          p.choiceIndex = -1;
          p.choiceText = '경계선(미선택)';
          return;
        }
      }

      const idx = Math.min(optionCount - 1, Math.max(0, Math.floor(relX / zoneWidth)));
      p.status = 'selected';
      p.choiceIndex = idx;
      p.choiceText = optionCount === 2 ? (idx === 0 ? 'O 선택' : 'X 선택') : `${idx + 1}번 선택`;
    }

    function renderStageCanvasFrame(canvas, video, optCount, correctAnswerIndex = -1, isRevealed = false) {
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width) || canvas.height !== Math.floor(rect.height)) {
        canvas.width = Math.floor(rect.width);
        canvas.height = Math.floor(rect.height);
      }
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const theme = THEME_CONFIGS[state.game.theme] || THEME_CONFIGS.classic;

      const canvasFont = readingFontStack(theme);
      ctx.clearRect(0, 0, w, h);

      // 배경(웹캠 또는 테마별 교실 스테이지 배경)
      if (state.game.cameraActive && video && video.readyState >= 2) {
        ctx.save();
        if (state.game.mirrorCamera) {
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0, w, h);
        ctx.restore();
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, theme.stageBgTop);
        grad.addColorStop(1, theme.stageBgBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const marginX = w * state.game.activeMarginRatio;
      const marginY = h * state.game.activeMarginRatio;
      const activeW = w - marginX * 2;
      const activeH = h - marginY * 2;
      const boundPx = w * state.game.boundaryWidthRatio;
      const is2x2 = optCount === 4 && state.game.choice4Layout === 'grid2x2';
      const zoneColors = theme.zonePalette || [
        'rgba(59, 130, 246, 0.18)',
        'rgba(168, 85, 247, 0.18)',
        'rgba(16, 185, 129, 0.18)',
        'rgba(245, 158, 11, 0.18)'
      ];

      if (state.game.cameraActive) {
        detectFacesOnVideoFrame(video);
      }
      const activeList = !isRevealed && state.game.cameraActive ? state.game.detectedHeads : [];
      activeList.forEach(p => evaluateParticipantZone(p, optCount));

      // 외곽 이탈 경고 테두리
      const hasOutside = activeList.some(p => p.status === 'outside');
      ctx.strokeStyle = hasOutside ? 'rgba(244, 63, 94, 0.9)' : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = hasOutside ? 6 : 2;
      ctx.strokeRect(marginX, marginY, activeW, activeH);

      const boundWarnCheck = (zx) => activeList.some(p => p.status === 'boundary' && Math.abs(p.x * w - zx) < boundPx * 2.5);
      const anyBoundaryCheck = () => activeList.some(p => p.status === 'boundary');
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const drawZone = (index, x, y, width, height) => {
        ctx.fillStyle = zoneColors[index % zoneColors.length];
        ctx.fillRect(x, y, width, height);
        const correct = isRevealed && index === correctAnswerIndex;
        if (correct) {
          const intensity = reducedMotion ? .46 : .34 + .2 * (1 + Math.sin(performance.now() / 230)) / 2;
          ctx.fillStyle = `rgba(16, 185, 129, ${intensity})`;
          ctx.fillRect(x, y, width, height);
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 6;
          ctx.strokeRect(x + 3, y + 3, Math.max(0, width - 6), Math.max(0, height - 6));
        }
        if(optCount===4&&canvas.id==='game-canvas')return;
        const label = optCount === 2 ? (index === 0 ? 'O' : 'X') : String(index + 1);
        const size = Math.min(180, width * .48, height * (is2x2 ? .28 : .56));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${size}px ${canvasFont}`;
        ctx.fillStyle = correct ? 'rgba(236,253,245,.88)' : 'rgba(255,255,255,.29)';
        ctx.fillText(label, x + width / 2, y + height / 2);
        if (correct) {
          ctx.font = `700 22px ${canvasFont}`;
          ctx.fillStyle = '#ecfdf5';
          ctx.fillText('✓ 정답', x + width / 2, y + 25);
        }
      };

      if (is2x2) {
        const halfW = activeW / 2;
        const halfH = activeH / 2;
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 2; c++) {
            const idx = r * 2 + c;
            const zx = marginX + c * halfW;
            const zy = marginY + r * halfH;
            drawZone(idx, zx, zy, halfW, halfH);
          }
        }
        const hasBound = anyBoundaryCheck();
        ctx.fillStyle = hasBound ? 'rgba(245, 158, 11, 0.88)' : 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(marginX + halfW - boundPx / 2, marginY, boundPx, activeH);
        const lineHeight = h * state.game.boundaryWidthRatio;
        ctx.fillRect(marginX, marginY + halfH - lineHeight / 2, activeW, lineHeight);
      } else {
        const zoneW = activeW / optCount;
        for (let i = 0; i < optCount; i++) {
          const zx = marginX + i * zoneW;
          drawZone(i, zx, marginY, zoneW, activeH);

          if (i > 0) {
            const hasBoundaryPerson = boundWarnCheck(zx);
            ctx.fillStyle = hasBoundaryPerson ? 'rgba(245, 158, 11, 0.88)' : 'rgba(255, 255, 255, 0.55)';
            ctx.fillRect(zx - boundPx / 2, marginY, boundPx, activeH);
          }
        }
      }

      
      const markers=state.game.cameraActive&&!isRevealed?
        visibleMarkers(activeList,performance.now()):activeList;
      for (const p of markers) {

        const px = p.x * w;
        const py = p.y * h;
        const headTopY=py-h*p.headRadius;
        {
          const style=labelStyle(p);
          if(bodyMode.reason&&state.game.cameraActive){style.text='판정 보류';style.bg='#92400e'}
          const badgeBg=style.bg;
          const name=optCount===4&&p.status==='selected'&&!p.recheck&&!p.eliminated&&!bodyMode.reason?
            canvas.zoneTexts?.[p.choiceIndex]:null;
          const badgeText=name?(p.tag?'#'+p.tag+' ':'')+name+' 선택':style.text;
          ctx.font = `700 13px ${canvasFont}`;
          const textW = ctx.measureText(badgeText).width;
          const pillW = Math.min(w,textW+24);
          const centerX=Math.max(pillW/2,Math.min(w-pillW/2,px));
          const pillH = 28;
          let badgeY = Math.max(pillH / 2 + 2, headTopY - pillH / 2 - state.game.headBadgeGapPx);
          if(optCount===4&&canvas.answerRects){
            const regions=canvas.answerRects.filter(r=>r.right>centerX-pillW/2&&r.left<centerX+pillW/2);
            const clear=y=>y>=pillH/2+1&&y<=h-pillH/2-1&&regions.every(r=>y+pillH/2<=r.top||y-pillH/2>=r.bottom);
            if(!clear(badgeY)){
              const candidates=regions.flatMap(r=>[r.top-pillH/2,r.bottom+pillH/2]).filter(clear);
              candidates.sort((a,b)=>Math.abs(a-badgeY)-Math.abs(b-badgeY));
              if(candidates.length)badgeY=candidates[0];
            }
          }
          if (badgeY + pillH / 2 < headTopY) {
            ctx.beginPath();
            ctx.moveTo(px, headTopY);
            ctx.lineTo(centerX, badgeY + pillH / 2);
            ctx.strokeStyle = badgeBg;
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          ctx.fillStyle = badgeBg;
          ctx.beginPath();
          ctx.roundRect(centerX - pillW / 2, badgeY - pillH / 2, pillW, pillH, 14);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badgeText,centerX,badgeY,Math.max(1,pillW-10));
        }
      }
    }

