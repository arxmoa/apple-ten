(() => {
  'use strict';

  const Engine = window.AppleEngine;

  function getThemeColors(theme) {
    if (theme === 'slate') {
      return {
        bgOuter: '#0b1019',
        cardBg: '#151d2c',
        cardBorder: '#283449',
        boardBg: '#0f1623',
        boardBorder: '#243044',
        text: '#f8fafc',
        muted: '#94a3b8',
        accent: '#fb7185',
        cleared: '#34d399',
        clearedSoft: 'rgba(52, 211, 153, 0.22)',
        alive: '#fb657c',
        golden: '#fbbf24',
        statBg: '#111827',
        statBorder: '#263248',
        winBg: 'rgba(52, 211, 153, 0.2)',
        winText: '#6ee7b7',
        loseBg: 'rgba(251, 113, 133, 0.2)',
        loseText: '#fda4af',
        drawBg: 'rgba(148, 163, 184, 0.2)',
        drawText: '#cbd5e1',
      };
    }
    if (theme === 'focus') {
      return {
        bgOuter: '#e5e7eb',
        cardBg: '#ffffff',
        cardBorder: '#cbd5e1',
        boardBg: '#f1f5f9',
        boardBorder: '#cbd5e1',
        text: '#111827',
        muted: '#4b5563',
        accent: '#111827',
        cleared: '#059669',
        clearedSoft: 'rgba(5, 150, 105, 0.16)',
        alive: '#334155',
        golden: '#d97706',
        statBg: '#f8fafc',
        statBorder: '#e2e8f0',
        winBg: 'rgba(5, 150, 105, 0.14)',
        winText: '#047857',
        loseBg: 'rgba(225, 29, 72, 0.12)',
        loseText: '#be123c',
        drawBg: 'rgba(100, 116, 139, 0.15)',
        drawText: '#334155',
      };
    }
    return {
      bgOuter: '#efe8dc',
      cardBg: '#ffffff',
      cardBorder: '#e4dac9',
      boardBg: '#f5efe4',
      boardBorder: '#e2d7c5',
      text: '#231f1b',
      muted: '#786e63',
      accent: '#dc454a',
      cleared: '#10b981',
      clearedSoft: 'rgba(16, 185, 129, 0.18)',
      alive: '#e85358',
      golden: '#f59e0b',
      statBg: '#faf7f2',
      statBorder: '#e8dfd1',
      winBg: 'rgba(16, 185, 129, 0.16)',
      winText: '#059669',
      loseBg: 'rgba(244, 63, 94, 0.14)',
      loseText: '#e11d48',
      drawBg: 'rgba(120, 110, 99, 0.15)',
      drawText: '#57534e',
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  // Generates a PNG Blob containing a scale-aware mini heatmap of cleared vs remaining apples
  function createResultPosterBlob(payload = {}) {
    return new Promise((resolve) => {
      const width = 900;
      const height = 1140;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      const pal = getThemeColors(payload.theme || 'cream');
      const rows = Math.max(1, Number(payload.rows) || 17);
      const cols = Math.max(1, Number(payload.cols) || 10);
      const totalCells = Math.max(1, Number(payload.totalCells) || rows * cols);
      const isTransposed = Boolean(payload.isTransposed);
      const vCols = isTransposed ? rows : cols;
      const vRows = isTransposed ? cols : rows;
      const board = payload.board instanceof Uint8Array ? payload.board : null;
      const goldenMask = payload.goldenMask instanceof Uint8Array ? payload.goldenMask : null;
      const myScore = Number(payload.score) || 0;
      const clearedCount = Number(payload.clearedApples) || 0;
      const remainCount = Math.max(0, totalCells - clearedCount);
      const isVersus = Boolean(
        payload.isVersus &&
        payload.rivalLabel &&
        payload.rivalScore != null &&
        Number.isFinite(Number(payload.rivalScore))
      );
      const rivalScore = isVersus ? Number(payload.rivalScore) : 0;

      // Outer backdrop
      ctx.fillStyle = pal.bgOuter;
      ctx.fillRect(0, 0, width, height);

      // Main card
      const padX = 48;
      const padY = 48;
      const cardW = width - padX * 2;
      const cardH = height - padY * 2;
      roundRect(ctx, padX, padY, cardW, cardH, 36);
      ctx.fillStyle = pal.cardBg;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = pal.cardBorder;
      ctx.stroke();

      // Header badge & title
      const innerX = padX + 44;
      const innerW = cardW - 88;
      let cursorY = padY + 46;

      ctx.fillStyle = pal.accent;
      ctx.font = '800 18px "Pretendard", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        isVersus ? 'APPLE TEN · VERSUS HEATMAP' : 'APPLE TEN · CLEAR HEATMAP',
        innerX,
        cursorY
      );

      let metaLine = String(payload.metaLine || '');
      if (isVersus && !metaLine.includes(payload.rivalLabel)) {
        metaLine = metaLine ? `${metaLine} · vs ${payload.rivalLabel}` : `vs ${payload.rivalLabel}`;
      }
      ctx.fillStyle = pal.muted;
      ctx.font = '700 18px "Pretendard", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(metaLine, innerX + innerW, cursorY);

      cursorY += 32;
      const rate = Math.min(100, Math.round((clearedCount / totalCells) * 100));

      if (isVersus) {
        ctx.fillStyle = pal.text;
        ctx.font = '900 46px "Pretendard", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${myScore} vs ${rivalScore}`, innerX, cursorY);

        const diff = myScore - rivalScore;
        const outcome = payload.versusOutcome || (diff > 0 ? 'win' : (diff < 0 ? 'lose' : 'draw'));
        let pillLabel = 'DRAW';
        let pillBg = pal.drawBg;
        let pillText = pal.drawText;
        if (outcome === 'win') {
          pillLabel = diff > 0 ? `WIN +${diff}` : 'WIN';
          pillBg = pal.winBg;
          pillText = pal.winText;
        } else if (outcome === 'lose') {
          pillLabel = diff < 0 ? `LOSE ${diff}` : 'LOSE';
          pillBg = pal.loseBg;
          pillText = pal.loseText;
        }

        ctx.font = '900 20px "Pretendard", system-ui, sans-serif';
        const pillTextW = Math.ceil(ctx.measureText(pillLabel).width);
        const pillW = pillTextW + 32;
        const pillH = 38;
        const pillX = innerX + innerW - pillW;
        const pillY = cursorY + 7;

        roundRect(ctx, pillX, pillY, pillW, pillH, 999);
        ctx.fillStyle = pillBg;
        ctx.fill();

        ctx.fillStyle = pillText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillLabel, pillX + pillW * 0.5, pillY + pillH * 0.5 + 1);

        ctx.fillStyle = pal.cleared;
        ctx.font = '800 20px "Pretendard", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(`CLEAR ${rate}%`, pillX - 16, pillY + pillH * 0.5 + 1);
      } else {
        ctx.fillStyle = pal.text;
        ctx.font = '900 48px "Pretendard", system-ui, sans-serif';
        ctx.textAlign = 'left';
        const scoreText = payload.isRush
          ? `${myScore} PTS`
          : `${myScore} / ${totalCells}`;
        ctx.fillText(scoreText, innerX, cursorY);

        ctx.fillStyle = pal.cleared;
        ctx.font = '800 24px "Pretendard", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`CLEAR ${rate}%`, innerX + innerW, cursorY + 12);
      }

      cursorY += 74;

      // Mini heatmap container
      const heatmapBoxH = 610;
      const legendReserve = 34;
      roundRect(ctx, innerX, cursorY, innerW, heatmapBoxH, 24);
      ctx.fillStyle = pal.boardBg;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = pal.boardBorder;
      ctx.stroke();

      const mapPad = 24;
      const mapAvailW = innerW - mapPad * 2;
      const mapAvailH = heatmapBoxH - legendReserve - mapPad * 2;
      const gap = vCols >= 15 || vRows >= 15 ? 4 : 6;
      const cellW = Math.floor((mapAvailW - (vCols - 1) * gap) / vCols);
      const cellH = Math.floor((mapAvailH - (vRows - 1) * gap) / vRows);
      const cellPx = Math.max(8, Math.min(cellW, cellH));
      const gridW = vCols * cellPx + (vCols - 1) * gap;
      const gridH = vRows * cellPx + (vRows - 1) * gap;
      const gridX = innerX + Math.floor((innerW - gridW) * 0.5);
      const gridY = cursorY + Math.floor((heatmapBoxH - legendReserve - gridH) * 0.5);

      for (let vr = 0; vr < vRows; vr++) {
        for (let vc = 0; vc < vCols; vc++) {
          const pos = Engine
            ? Engine.viewToCanonical(vr, vc, isTransposed)
            : (isTransposed ? { r: vc, c: vr } : { r: vr, c: vc });
          const idx = pos.r * cols + pos.c;
          const isAlive = board ? board[idx] > 0 : false;
          const isGolden = isAlive && goldenMask ? goldenMask[idx] === 1 : false;

          const x = gridX + vc * (cellPx + gap);
          const y = gridY + vr * (cellPx + gap);
          const rad = Math.max(3, Math.floor(cellPx * 0.28));

          if (!isAlive) {
            // Cleared apple cell
            roundRect(ctx, x, y, cellPx, cellPx, rad);
            ctx.fillStyle = pal.clearedSoft;
            ctx.fill();

            ctx.fillStyle = pal.cleared;
            ctx.beginPath();
            ctx.arc(x + cellPx * 0.5, y + cellPx * 0.5, Math.max(2.2, cellPx * 0.16), 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Remaining apple cell
            roundRect(ctx, x, y, cellPx, cellPx, rad);
            ctx.fillStyle = isGolden ? pal.golden : pal.alive;
            ctx.fill();
          }
        }
      }

      // Dynamic width legend inside heatmap bottom-left (prevents overlap across OS fonts)
      const legendItems = [
        { color: pal.cleared, text: `제거 ${clearedCount}칸` },
        { color: pal.alive, text: `남은 ${remainCount}칸` },
      ];
      if (payload.isRush) {
        legendItems.push({ color: pal.golden, text: '황금' });
      }

      const legendY = cursorY + heatmapBoxH - 20;
      ctx.font = '700 14px "Pretendard", system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      let lx = innerX + 24;
      for (let i = 0; i < legendItems.length; i++) {
        const item = legendItems[i];
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(lx, legendY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.muted;
        ctx.fillText(item.text, lx + 12, legendY);
        lx += 12 + Math.ceil(ctx.measureText(item.text).width) + 26;
      }

      cursorY += heatmapBoxH + 24;

      // Bottom 3 stat cards
      const stats = [
        { label: 'MAX COMBO', value: `x${Number(payload.maxCombo) || 1}` },
        { label: 'MAX CLEAR', value: `${Number(payload.maxClear) || 0}개` },
        { label: 'SEED', value: `#${String(payload.seed || '------')}` },
      ];
      const statGap = 16;
      const statW = Math.floor((innerW - statGap * 2) / 3);
      const statH = 92;

      for (let i = 0; i < stats.length; i++) {
        const sx = innerX + i * (statW + statGap);
        roundRect(ctx, sx, cursorY, statW, statH, 18);
        ctx.fillStyle = pal.statBg;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = pal.statBorder;
        ctx.stroke();

        ctx.fillStyle = pal.muted;
        ctx.font = '800 13px "Pretendard", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(stats[i].label, sx + statW * 0.5, cursorY + 16);

        ctx.fillStyle = pal.text;
        ctx.font = '900 28px "Pretendard", system-ui, sans-serif';
        ctx.fillText(stats[i].value, sx + statW * 0.5, cursorY + 40);
      }

      // Footer challenge URL hint
      ctx.fillStyle = pal.muted;
      ctx.font = '600 14px "Pretendard", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        String(payload.footerText || 'arxmoa.github.io/apple-ten · 같은 시드로 도전해보세요!'),
        width * 0.5,
        padY + cardH - 18
      );

      canvas.toBlob((blob) => resolve(blob || null), 'image/png');
    });
  }

  async function shareOrDownloadPoster(payload = {}) {
    const blob = await createResultPosterBlob(payload);
    if (!blob) {
      return { ok: false, method: 'none' };
    }

    const fileName = `apple-ten-${String(payload.seed || 'result').toLowerCase()}.png`;
    const file = typeof File !== 'undefined'
      ? new File([blob], fileName, { type: 'image/png' })
      : null;

    if (
      file &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: 'APPLE TEN 결과 포스터',
          text: payload.shareText || `APPLE TEN #${payload.seed || ''} · ${payload.score || 0}점`,
          files: [file],
        });
        return { ok: true, method: 'share' };
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return { ok: false, method: 'cancelled' };
        }
      }
    }

    try {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      return { ok: true, method: 'download' };
    } catch {
      return { ok: false, method: 'none' };
    }
  }

  window.ApplePoster = {
    createResultPosterBlob,
    shareOrDownloadPoster,
  };
})();
