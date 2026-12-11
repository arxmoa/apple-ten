(() => {
  'use strict';

  const Engine = window.AppleEngine;
  const GHOST_VERSION = 1;
  const WAIT_MARKER = 255;

  const AI_TIERS = {
    rookie: {
      id: 'rookie',
      label: '입문 AI',
      shortLabel: '입문',
      baseMin: 2.25,
      baseMax: 3.65,
      complexityScale: 0.16,
      multiPref: 0.18,
      topPool: 10,
      firstDelay: 1.9,
      desc: '여유로운 속도 · 주로 인접 2개 조합 위주',
    },
    pro: {
      id: 'pro',
      label: '중수 AI',
      shortLabel: '중수',
      baseMin: 1.35,
      baseMax: 2.25,
      complexityScale: 0.12,
      multiPref: 0.52,
      topPool: 6,
      firstDelay: 1.3,
      desc: '탄탄한 템포 · 빈칸 너머 3개 조합 탐색',
    },
    master: {
      id: 'master',
      label: '고수 AI',
      shortLabel: '고수',
      baseMin: 0.78,
      baseMax: 1.42,
      complexityScale: 0.08,
      multiPref: 0.86,
      topPool: 3,
      firstDelay: 0.85,
      desc: '빠른 연쇄 템포 · 3~5개 다중 묶음 우선 공략',
    },
  };

  function normalizeTier(raw) {
    const key = String(raw || '').toLowerCase().trim();
    if (key === 'rookie' || key === 'easy') return 'rookie';
    if (key === 'master' || key === 'hard') return 'master';
    if (key === 'self' || key === 'ghost') return 'self';
    return 'pro';
  }

  function getAiTierConfig(raw) {
    const id = normalizeTier(raw);
    return AI_TIERS[id] || AI_TIERS.pro;
  }

  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    if (!str || typeof str !== 'string') return null;
    const clean = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
    const bin = atob(clean + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  // Compact 3-byte-per-move encoding: [dtDeci, r1*cols+c1, r2*cols+c2]
  function encodeGhost(moves, cols) {
    if (!Array.isArray(moves) || moves.length === 0) return '';
    const raw = [GHOST_VERSION];

    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      let dt = Math.max(1, Math.round(m.dtDeci));
      while (dt > 250) {
        raw.push(250, WAIT_MARKER, WAIT_MARKER);
        dt -= 250;
      }
      const idx1 = m.r1 * cols + m.c1;
      const idx2 = m.r2 * cols + m.c2;
      if (idx1 < 0 || idx1 >= 255 || idx2 < 0 || idx2 >= 255) continue;
      raw.push(dt, idx1, idx2);
    }

    if (raw.length <= 1) return '';
    try {
      return bytesToBase64Url(new Uint8Array(raw));
    } catch {
      return '';
    }
  }

  function decodeGhost(encoded, rows, cols) {
    if (!encoded || typeof encoded !== 'string') return null;
    try {
      const bytes = base64UrlToBytes(encoded);
      if (!bytes || bytes.length < 4) return null;
      if (bytes[0] !== GHOST_VERSION) return null;
      if ((bytes.length - 1) % 3 !== 0) return null;

      const maxIdx = rows * cols;
      const moves = [];
      let totalDeci = 0;

      for (let i = 1; i < bytes.length; i += 3) {
        const dt = bytes[i];
        const idx1 = bytes[i + 1];
        const idx2 = bytes[i + 2];
        totalDeci += dt;

        if (idx1 === WAIT_MARKER && idx2 === WAIT_MARKER) {
          continue;
        }
        if (idx1 >= maxIdx || idx2 >= maxIdx) return null;

        const r1 = Math.floor(idx1 / cols);
        const c1 = idx1 % cols;
        const r2 = Math.floor(idx2 / cols);
        const c2 = idx2 % cols;
        if (r1 > r2 || c1 > c2) return null;

        moves.push({
          timeSec: totalDeci / 10,
          r1,
          c1,
          r2,
          c2,
        });
      }

      return moves.length > 0 ? moves : null;
    } catch {
      return null;
    }
  }

  function createRecorder(cols) {
    const moves = [];
    let lastDeci = 0;

    function record(elapsedSec, r1, c1, r2, c2) {
      const currDeci = Math.max(lastDeci + 1, Math.round(elapsedSec * 10));
      const dtDeci = currDeci - lastDeci;
      lastDeci = currDeci;
      moves.push({ dtDeci, r1, c1, r2, c2 });
    }

    function encode() {
      return encodeGhost(moves, cols);
    }

    function count() {
      return moves.length;
    }

    return { record, encode, count };
  }

  function createSession(config) {
    const type = config.type === 'ghost' ? 'ghost' : 'ai';
    const rows = config.rows;
    const cols = config.cols;
    const totalCells = rows * cols;
    const board = new Uint8Array(config.initialBoard);
    const analyzer = Engine.createAnalyzer(board, rows, cols);
    const tierCfg = type === 'ai' ? getAiTierConfig(config.tier) : null;
    const rng = Engine.createRng(`rival:${type}:${config.tier || 'ghost'}:${config.seed || 'S'}`);

    const ghostMoves = type === 'ghost' && Array.isArray(config.ghostMoves)
      ? config.ghostMoves
      : [];
    let ghostCursor = 0;

    const session = {
      type,
      tier: config.tier || 'pro',
      label: config.label || (tierCfg ? tierCfg.label : '고스트'),
      rows,
      cols,
      totalCells,
      board,
      score: 0,
      combo: 0,
      maxCombo: 1,
      maxClear: 0,
      lastClearSec: -10,
      status: 'playing', // 'playing' | 'deadlock' | 'perfect' | 'finished'
      flashes: [],
      nextActionSec: tierCfg ? tierCfg.firstDelay * (0.85 + rng() * 0.35) : 0,
    };

    function applyMove(r1, c1, r2, c2, timeSec, recordFlash = true) {
      const sum = analyzer.rectSum(r1, c1, r2, c2);
      if (sum !== Engine.TARGET_SUM) return null;

      const clearedCells = [];
      for (let r = r1; r <= r2; r++) {
        const off = r * cols;
        for (let c = c1; c <= c2; c++) {
          const idx = off + c;
          if (board[idx] > 0) {
            board[idx] = 0;
            clearedCells.push({ r, c });
          }
        }
      }

      const cleared = clearedCells.length;
      if (cleared === 0) return null;

      if (session.lastClearSec >= 0 && (timeSec - session.lastClearSec) <= 3.0) {
        session.combo += 1;
      } else {
        session.combo = 1;
      }
      session.lastClearSec = timeSec;
      if (session.combo > session.maxCombo) session.maxCombo = session.combo;
      if (cleared > session.maxClear) session.maxClear = cleared;

      session.score += cleared;
      analyzer.rebuild();

      if (recordFlash) {
        session.flashes.push({
          r1,
          c1,
          r2,
          c2,
          cells: clearedCells,
          life: 0.72,
          maxLife: 0.72,
        });
        if (session.flashes.length > 5) session.flashes.shift();
      }

      if (session.score >= totalCells) {
        session.status = 'perfect';
      }

      return {
        cleared,
        combo: session.combo,
        score: session.score,
        status: session.status,
      };
    }

    function collectAiMoves() {
      const moves = [];
      for (let r1 = 0; r1 < rows; r1++) {
        for (let r2 = r1; r2 < rows; r2++) {
          for (let c1 = 0; c1 < cols; c1++) {
            for (let c2 = c1; c2 < cols; c2++) {
              const s = analyzer.rectSum(r1, c1, r2, c2);
              if (s > Engine.TARGET_SUM) break;
              if (s !== Engine.TARGET_SUM) continue;

              if (
                analyzer.rectCount(r1, c1, r1, c2) > 0 &&
                analyzer.rectCount(r2, c1, r2, c2) > 0 &&
                analyzer.rectCount(r1, c1, r2, c1) > 0 &&
                analyzer.rectCount(r1, c2, r2, c2) > 0
              ) {
                const apples = analyzer.rectCount(r1, c1, r2, c2);
                const area = (r2 - r1 + 1) * (c2 - c1 + 1);
                moves.push({ r1, c1, r2, c2, apples, area });
              }
            }
          }
        }
      }
      return moves;
    }

    function pickAiMove(moves) {
      const pref = tierCfg.multiPref;
      // Score each move: lower = preferred
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const gapPenalty = (m.area - m.apples) * (1.4 - pref * 0.85);
        const multiReward = (m.apples - 2) * (pref * 6.5 - 1.1);
        const jitter = rng() * (2.6 - pref * 1.4);
        m._rank = m.area * 0.45 + gapPenalty - multiReward + jitter;
      }
      moves.sort((a, b) => a._rank - b._rank);
      const poolSize = Math.min(moves.length, tierCfg.topPool);
      return moves[Math.floor(rng() * poolSize)];
    }

    function scheduleNextAi(move, remainingMovesCount, nowSec) {
      const span = tierCfg.baseMin + rng() * (tierCfg.baseMax - tierCfg.baseMin);
      const areaDelay = move ? Math.min(1.1, Math.max(0, move.area - 2) * tierCfg.complexityScale) : 0;
      const scarceDelay = remainingMovesCount <= 6 ? 0.55 : (remainingMovesCount <= 12 ? 0.22 : 0);
      // Scale slight tempo adjustment for smaller boards
      const scaleFactor = totalCells <= 60 ? 0.92 : (totalCells <= 104 ? 0.96 : 1.0);
      session.nextActionSec = nowSec + (span + areaDelay + scarceDelay) * scaleFactor;
    }

    function step(elapsedSec, dt) {
      for (let i = session.flashes.length - 1; i >= 0; i--) {
        session.flashes[i].life -= dt;
        if (session.flashes[i].life <= 0) session.flashes.splice(i, 1);
      }

      if (session.status !== 'playing') return null;

      if (type === 'ghost') {
        let lastEvt = null;
        while (ghostCursor < ghostMoves.length && ghostMoves[ghostCursor].timeSec <= elapsedSec) {
          const gm = ghostMoves[ghostCursor++];
          const evt = applyMove(gm.r1, gm.c1, gm.r2, gm.c2, gm.timeSec, true);
          if (evt) lastEvt = evt;
          if (session.status !== 'playing') break;
        }
        if (ghostCursor >= ghostMoves.length && session.status === 'playing') {
          session.status = session.score >= totalCells ? 'perfect' : 'finished';
        }
        return lastEvt;
      }

      // AI Rival step
      if (elapsedSec < session.nextActionSec) return null;

      const moves = collectAiMoves();
      if (moves.length === 0) {
        session.status = session.score >= totalCells ? 'perfect' : 'deadlock';
        return { cleared: 0, combo: 0, score: session.score, status: session.status };
      }

      const picked = pickAiMove(moves);
      const evt = applyMove(picked.r1, picked.c1, picked.r2, picked.c2, elapsedSec, true);
      if (session.status === 'playing') {
        const afterCount = Math.max(0, moves.length - 1);
        scheduleNextAi(picked, afterCount, elapsedSec);
      }
      return evt;
    }

    // Fairly simulates the remainder of the match when the player finishes early (perfect/deadlock)
    function fastForwardTo(endSec) {
      if (session.status !== 'playing') return;

      if (type === 'ghost') {
        while (ghostCursor < ghostMoves.length && ghostMoves[ghostCursor].timeSec <= endSec) {
          const gm = ghostMoves[ghostCursor++];
          applyMove(gm.r1, gm.c1, gm.r2, gm.c2, gm.timeSec, false);
          if (session.status !== 'playing') break;
        }
        if (session.status === 'playing') {
          session.status = session.score >= totalCells ? 'perfect' : 'finished';
        }
        return;
      }

      let guard = 0;
      while (session.status === 'playing' && session.nextActionSec <= endSec && guard < 180) {
        guard += 1;
        const t = session.nextActionSec;
        const moves = collectAiMoves();
        if (moves.length === 0) {
          session.status = session.score >= totalCells ? 'perfect' : 'deadlock';
          break;
        }
        const picked = pickAiMove(moves);
        applyMove(picked.r1, picked.c1, picked.r2, picked.c2, t, false);
        if (session.status === 'playing') {
          scheduleNextAi(picked, Math.max(0, moves.length - 1), t);
        }
      }
    }

    function renderPip(canvas, isTransposed, theme) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const vCols = isTransposed ? rows : cols;
      const vRows = isTransposed ? cols : rows;

      // Fit cleanly inside compact PIP frame while keeping exact aspect ratio
      const maxW = isTransposed ? 62 : 36;
      const maxH = isTransposed ? 38 : 48;
      const cellPx = Math.max(2, Math.floor(Math.min(maxW / vCols, maxH / vRows)));
      const pad = 3;
      const cssW = vCols * cellPx + pad * 2;
      const cssH = vRows * cellPx + pad * 2;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
        canvas.width = cssW * dpr;
        canvas.height = cssH * dpr;
        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isSlate = theme === 'slate';
      const isFocus = theme === 'focus';
      ctx.fillStyle = isSlate ? '#0d1320' : (isFocus ? '#eef0f4' : '#efe7da');
      ctx.fillRect(0, 0, cssW, cssH);

      const aliveColor = isFocus ? '#4b5563' : (isSlate ? '#fb657c' : '#e05256');
      const emptyColor = isSlate ? 'rgba(148,163,184,0.14)' : 'rgba(120,110,99,0.14)';
      const dotR = Math.max(0.85, cellPx * 0.34);

      for (let vr = 0; vr < vRows; vr++) {
        for (let vc = 0; vc < vCols; vc++) {
          const { r, c } = Engine.viewToCanonical(vr, vc, isTransposed);
          const val = board[r * cols + c];
          const cx = pad + vc * cellPx + cellPx * 0.5;
          const cy = pad + vr * cellPx + cellPx * 0.5;

          ctx.fillStyle = val > 0 ? aliveColor : emptyColor;
          ctx.beginPath();
          ctx.arc(cx, cy, val > 0 ? dotR : Math.max(0.55, dotR * 0.55), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Live glowing flash for rival's recent clear rectangles
      for (let i = 0; i < session.flashes.length; i++) {
        const fl = session.flashes[i];
        const a = Math.max(0, fl.life / fl.maxLife);
        const v = Engine.canonicalRectToView(fl.r1, fl.c1, fl.r2, fl.c2, isTransposed);
        const x = pad + v.vc1 * cellPx;
        const y = pad + v.vr1 * cellPx;
        const w = (v.vc2 - v.vc1 + 1) * cellPx;
        const h = (v.vr2 - v.vr1 + 1) * cellPx;

        ctx.fillStyle = `rgba(16, 185, 129, ${a * 0.35})`;
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = `rgba(245, 158, 11, ${a})`;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 0.5, y + 0.5, Math.max(1, w - 1), Math.max(1, h - 1));

        ctx.fillStyle = `rgba(52, 211, 153, ${a})`;
        for (let k = 0; k < fl.cells.length; k++) {
          const cell = fl.cells[k];
          const vr = isTransposed ? cell.c : cell.r;
          const vc = isTransposed ? cell.r : cell.c;
          const cx = pad + vc * cellPx + cellPx * 0.5;
          const cy = pad + vr * cellPx + cellPx * 0.5;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(1.2, dotR * 1.2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    session.step = step;
    session.fastForwardTo = fastForwardTo;
    session.renderPip = renderPip;
    return session;
  }

  window.AppleRival = {
    AI_TIERS,
    normalizeTier,
    getAiTierConfig,
    encodeGhost,
    decodeGhost,
    createRecorder,
    createSession,
  };
})();
