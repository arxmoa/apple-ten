(() => {
  'use strict';

  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);

  const apples = [];
  const sparks = [];
  const flashes = [];
  const popups = [];

  let rafId = null;
  let lastTs = 0;

  function resize() {
    if (!canvas || !ctx) return;
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function drawRoundedRect(x, y, w, h, r) {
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

  function ensureLoop() {
    if (rafId !== null || !ctx) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function clear() {
    apples.length = 0;
    sparks.length = 0;
    flashes.length = 0;
    popups.length = 0;
    if (ctx) {
      ctx.clearRect(0, 0, W, H);
    }
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function getPalette(theme) {
    if (theme === 'slate') {
      return {
        appleTop: '#fb7185',
        appleBottom: '#e11d48',
        leaf: '#34d399',
        flashFill: 'rgba(52, 211, 153, 0.22)',
        flashStroke: '#34d399',
        sparkColors: ['#34d399', '#fbbf24', '#fb7185', '#f8fafc'],
        scoreColor: '#34d399',
        bigScoreColor: '#fde047',
        comboColor: '#fbbf24',
        penaltyColor: '#fb7185',
        textStroke: 'rgba(15, 23, 42, 0.9)',
      };
    }
    if (theme === 'focus') {
      return {
        tileBg: '#10b981',
        tileBorder: '#059669',
        tileText: '#ffffff',
        flashFill: 'rgba(16, 185, 129, 0.18)',
        flashStroke: '#059669',
        sparkColors: ['#10b981', '#f59e0b', '#111827'],
        scoreColor: '#059669',
        bigScoreColor: '#d97706',
        comboColor: '#ea580c',
        penaltyColor: '#e11d48',
        textStroke: 'rgba(255, 255, 255, 0.94)',
      };
    }
    return {
      appleTop: '#f06266',
      appleBottom: '#dc454a',
      leaf: '#38a169',
      flashFill: 'rgba(16, 185, 129, 0.2)',
      flashStroke: '#10b981',
      sparkColors: ['#10b981', '#f59e0b', '#f06266', '#ffffff'],
      scoreColor: '#059669',
      bigScoreColor: '#d97706',
      comboColor: '#ea580c',
      penaltyColor: '#dc2626',
      textStroke: 'rgba(255, 255, 255, 0.94)',
    };
  }

  function spawnPenalty(x, y, sum, penaltySec, theme) {
    if (!ctx) return;
    const palette = getPalette(theme);
    const safeX = clamp(x, 70, W - 70);
    const safeY = clamp(y, 76, H - 64);

    popups.push({
      x: safeX,
      y: safeY,
      vy: -54,
      text: `-${penaltySec}s (${sum})`,
      size: 21,
      color: palette.penaltyColor,
      stroke: palette.textStroke,
      life: 0.85,
      maxLife: 0.85,
    });

    ensureLoop();
  }

  function spawnClearBurst(items, bounds, count, combo, theme) {
    if (!ctx || !items || items.length === 0) return;

    const palette = getPalette(theme);
    const centerX = bounds ? (bounds.left + bounds.right) * 0.5 : items[0].x;
    const centerY = bounds ? (bounds.top + bounds.bottom) * 0.5 : items[0].y;

    if (bounds) {
      flashes.push({
        x: bounds.left - 3,
        y: bounds.top - 3,
        w: Math.max(24, bounds.right - bounds.left + 6),
        h: Math.max(24, bounds.bottom - bounds.top + 6),
        fill: palette.flashFill,
        stroke: palette.flashStroke,
        life: 0.24,
        maxLife: 0.24,
      });
    }

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const dx = it.x - centerX;
      const spreadVx = clamp(dx * 1.4, -120, 120) + (Math.random() - 0.5) * 140;
      const popVy = -(210 + Math.random() * 140 + (count >= 3 ? 45 : 0));

      apples.push({
        x: it.x,
        y: it.y,
        vx: spreadVx,
        vy: popVy,
        size: it.size,
        value: it.value,
        angle: (Math.random() - 0.5) * 0.25,
        vr: (spreadVx >= 0 ? 1 : -1) * (2.6 + Math.random() * 4.4),
        gravity: 1180,
        life: 1.35,
        maxLife: 1.35,
        theme,
        palette,
      });

      const sparkCount = count >= 3 ? 6 : 4;
      for (let s = 0; s < sparkCount; s++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 70 + Math.random() * 170;
        sparks.push({
          x: it.x,
          y: it.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 40,
          size: 2.2 + Math.random() * 2.6,
          color: palette.sparkColors[Math.floor(Math.random() * palette.sparkColors.length)],
          life: 0.32 + Math.random() * 0.24,
          maxLife: 0.56,
        });
      }
    }

    const safeX = clamp(centerX, 56, W - 56);
    const safeY = clamp(centerY, 72, H - 56);
    const bang = count >= 4 ? '!!' : (count === 3 ? '!' : '');
    const scoreText = `+${count}${bang}`;

    popups.push({
      x: safeX,
      y: safeY,
      vy: -56,
      text: scoreText,
      size: count >= 4 ? 30 : (count === 3 ? 26 : 22),
      color: count >= 3 ? palette.bigScoreColor : palette.scoreColor,
      stroke: palette.textStroke,
      life: 0.78,
      maxLife: 0.78,
    });

    if (combo >= 2) {
      popups.push({
        x: safeX,
        y: safeY + 23,
        vy: -42,
        text: `COMBO x${combo}`,
        size: 13.5,
        color: palette.comboColor,
        stroke: palette.textStroke,
        life: 0.85,
        maxLife: 0.85,
      });
    }

    ensureLoop();
  }

  function drawPoppingApple(a) {
    // Matches the airy 82% flat-soft apple silhouette on the board
    const r = a.size * 0.41;
    const age = a.maxLife - a.life;
    const popScale = age < 0.08 ? 1 + (age / 0.08) * 0.16 : Math.max(0.86, 1.16 - (age - 0.08) * 0.25);
    const alpha = a.life < 0.28 ? clamp(a.life / 0.28, 0, 1) : 1;

    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = alpha;

    if (a.theme === 'focus') {
      const box = a.size * 0.84;
      drawRoundedRect(-box * 0.5, -box * 0.5, box, box, box * 0.26);
      ctx.fillStyle = a.palette.tileBg;
      ctx.fill();
      ctx.strokeStyle = a.palette.tileBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = a.palette.tileText;
      ctx.font = `900 ${Math.max(13, Math.floor(a.size * 0.52))}px "Pretendard", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(a.value), 0, 0.5);
    } else {
      const grad = ctx.createLinearGradient(-r * 0.6, -r, r * 0.6, r);
      grad.addColorStop(0, a.palette.appleTop);
      grad.addColorStop(1, a.palette.appleBottom);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle tucked leaf accent
      ctx.save();
      ctx.translate(r * 0.28, -r * 0.74);
      ctx.rotate(-0.35);
      ctx.fillStyle = a.palette.leaf;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.24, r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(12, Math.floor(a.size * 0.48))}px "Pretendard", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(a.value), 0, 0.5);
    }

    ctx.restore();
  }

  function frame(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;

    ctx.clearRect(0, 0, W, H);

    for (let i = flashes.length - 1; i >= 0; i--) {
      const fl = flashes[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        flashes.splice(i, 1);
        continue;
      }
      const t = fl.life / fl.maxLife;
      const expand = (1 - t) * 8;
      ctx.save();
      ctx.globalAlpha = t;
      drawRoundedRect(fl.x - expand * 0.5, fl.y - expand * 0.5, fl.w + expand, fl.h + expand, 12);
      ctx.fillStyle = fl.fill;
      ctx.fill();
      ctx.strokeStyle = fl.stroke;
      ctx.lineWidth = 2.5 * t;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 420 * dt;
      sp.vx *= Math.pow(0.25, dt);

      ctx.save();
      ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0, 1);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = apples.length - 1; i >= 0; i--) {
      const a = apples[i];
      a.life -= dt;
      a.vy += a.gravity * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle += a.vr * dt;

      if (a.life <= 0 || a.y > H + a.size * 2) {
        apples.splice(i, 1);
        continue;
      }
      drawPoppingApple(a);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.life -= dt;
      if (p.life <= 0) {
        popups.splice(i, 1);
        continue;
      }
      p.y += p.vy * dt;
      p.vy *= Math.pow(0.18, dt);

      const t = p.life / p.maxLife;
      const age = p.maxLife - p.life;
      const scale = age < 0.08 ? 0.72 + (age / 0.08) * 0.36 : 1.0;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = t < 0.35 ? clamp(t / 0.35, 0, 1) : 1;
      ctx.font = `900 ${p.size}px "Pretendard", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = p.stroke;
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }

    if (apples.length > 0 || sparks.length > 0 || flashes.length > 0 || popups.length > 0) {
      rafId = requestAnimationFrame(frame);
    } else {
      rafId = null;
    }
  }

  window.AppleFX = {
    spawnClearBurst,
    spawnPenalty,
    clear,
  };
})();
