(() => {
  'use strict';

  const Engine = window.AppleEngine;
  const STORAGE_KEY = 'apple_ten_v1';
  const GAME_DURATION = 120;
  const CORE_RATIO = 0.62;
  const GRID_GAP = 3;

  const ui = {
    hudScore: document.getElementById('hud-score'),
    hudTime: document.getElementById('hud-time'),
    hudMoves: document.getElementById('hud-moves'),
    hudSeed: document.getElementById('hud-seed'),
    timeFill: document.getElementById('time-fill'),
    restartBtn: document.getElementById('restart-btn'),

    boardStage: document.getElementById('board-stage'),
    boardFrame: document.getElementById('board-frame'),
    boardGrid: document.getElementById('board-grid'),
    dragBox: document.getElementById('drag-box'),
    sumBadge: document.getElementById('sum-badge'),

    startOverlay: document.getElementById('start-overlay'),
    seedBanner: document.getElementById('seed-banner'),
    bestScore: document.getElementById('best-score'),
    layoutLabel: document.getElementById('layout-label'),
    startBtn: document.getElementById('start-btn'),

    gameoverOverlay: document.getElementById('gameover-overlay'),
    overEyebrow: document.getElementById('over-eyebrow'),
    overTitle: document.getElementById('over-title'),
    finalScore: document.getElementById('final-score'),
    newBestPill: document.getElementById('new-best-pill'),
    finalSeed: document.getElementById('final-seed'),
    finalRate: document.getElementById('final-rate'),
    finalTime: document.getElementById('final-time'),
    finalMaxClear: document.getElementById('final-max-clear'),
    retryNewBtn: document.getElementById('retry-new-btn'),
    retrySameBtn: document.getElementById('retry-same-btn'),
  };

  let meta = loadMeta();
  let urlSeed = parseUrlSeed();

  function loadMeta() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { bestScore: 0 };
      const parsed = JSON.parse(raw);
      return { bestScore: Number(parsed.bestScore) || 0 };
    } catch {
      return { bestScore: 0 };
    }
  }

  function saveMeta() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch {
      // ignore storage errors
    }
  }

  function parseUrlSeed() {
    try {
      const params = new URLSearchParams(window.location.search);
      return Engine.sanitizeSeed(params.get('seed'));
    } catch {
      return '';
    }
  }

  // Runtime state
  let state = {
    mode: 'title', // 'title' | 'playing' | 'gameover'
    seed: '',
    board: new Uint8Array(Engine.TOTAL_CELLS),
    analyzer: null,
    validMoves: 0,
    score: 0,
    maxClear: 0,
    timeLeft: GAME_DURATION,
    lastTickTs: 0,
  };

  // Layout geometry (supports live portrait 10x17 <-> landscape 17x10 transpose)
  let layout = {
    isTransposed: false,
    viewRows: Engine.CANONICAL_ROWS,
    viewCols: Engine.CANONICAL_COLS,
    cellSize: 32,
    gap: GRID_GAP,
  };

  // DOM cell lookup indexed by canonical index (r * 10 + c)
  let cellEls = new Array(Engine.TOTAL_CELLS);
  let highlightedIndices = [];

  // Active pointer drag state
  let drag = {
    active: false,
    pointerId: null,
    gridRect: null,
    startX: 0,
    startY: 0,
    currX: 0,
    currY: 0,
    selection: null, // { cr1, cc1, cr2, cc2, sum, count }
    wasExactTen: false,
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function haptic(ms) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore unsupported browsers
      }
    }
  }

  function computeLayout() {
    const rect = ui.boardStage.getBoundingClientRect();
    const availW = Math.max(200, rect.width - 16);
    const availH = Math.max(200, rect.height - 16);

    // Choose orientation that maximizes square apple cell size
    const portraitCell = Math.min(
      (availW - (Engine.CANONICAL_COLS - 1) * GRID_GAP) / Engine.CANONICAL_COLS,
      (availH - (Engine.CANONICAL_ROWS - 1) * GRID_GAP) / Engine.CANONICAL_ROWS
    );
    const landscapeCell = Math.min(
      (availW - (Engine.CANONICAL_ROWS - 1) * GRID_GAP) / Engine.CANONICAL_ROWS,
      (availH - (Engine.CANONICAL_COLS - 1) * GRID_GAP) / Engine.CANONICAL_COLS
    );

    const isTransposed = landscapeCell > portraitCell * 1.04;
    const viewCols = isTransposed ? Engine.CANONICAL_ROWS : Engine.CANONICAL_COLS;
    const viewRows = isTransposed ? Engine.CANONICAL_COLS : Engine.CANONICAL_ROWS;
    const cellSize = Math.max(18, Math.floor(isTransposed ? landscapeCell : portraitCell));

    layout = { isTransposed, viewRows, viewCols, cellSize, gap: GRID_GAP };

    ui.boardGrid.style.setProperty('--cell-size', `${cellSize}px`);
    ui.boardGrid.style.setProperty('--cell-font', `${Math.max(12, Math.floor(cellSize * 0.52))}px`);
    ui.boardGrid.style.gap = `${GRID_GAP}px`;
    ui.boardGrid.style.gridTemplateColumns = `repeat(${viewCols}, ${cellSize}px)`;
    ui.boardGrid.style.gridTemplateRows = `repeat(${viewRows}, ${cellSize}px)`;

    ui.layoutLabel.textContent = isTransposed ? '17 × 10 (가로)' : '10 × 17 (세로)';
  }

  function renderBoardDOM() {
    const frag = document.createDocumentFragment();
    cellEls = new Array(Engine.TOTAL_CELLS);

    for (let vr = 0; vr < layout.viewRows; vr++) {
      for (let vc = 0; vc < layout.viewCols; vc++) {
        const { r, c } = Engine.viewToCanonical(vr, vc, layout.isTransposed);
        const idx = r * Engine.CANONICAL_COLS + c;
        const val = state.board[idx];

        const cell = document.createElement('div');
        cell.className = val === 0 ? 'cell is-empty' : 'cell';

        const body = document.createElement('div');
        body.className = 'apple-body';

        const num = document.createElement('span');
        num.className = 'apple-num';
        num.textContent = val > 0 ? String(val) : '';

        body.appendChild(num);
        cell.appendChild(body);
        frag.appendChild(cell);

        cellEls[idx] = cell;
      }
    }

    ui.boardGrid.innerHTML = '';
    ui.boardGrid.appendChild(frag);
    highlightedIndices = [];
  }

  function initBoard(seedInput = '') {
    const created = Engine.createCanonicalBoard(seedInput);
    state.seed = created.seed;
    state.board = created.board;
    state.analyzer = Engine.createAnalyzer(state.board);
    state.validMoves = state.analyzer.scanValidMoves().count;
    state.score = 0;
    state.maxClear = 0;
    state.timeLeft = GAME_DURATION;

    clearDragVisuals();
    computeLayout();
    renderBoardDOM();
    updateHud();
  }

  function startGame(seedInput = '') {
    initBoard(seedInput);
    state.mode = 'playing';
    state.lastTickTs = performance.now();
    ui.startOverlay.hidden = true;
    ui.gameoverOverlay.hidden = true;
  }

  function endGame(reason) {
    if (state.mode === 'gameover') return;
    state.mode = 'gameover';
    clearDragVisuals();

    const isNewBest = state.score > meta.bestScore;
    if (isNewBest) {
      meta.bestScore = state.score;
      saveMeta();
      ui.bestScore.textContent = String(meta.bestScore);
    }

    if (reason === 'perfect') {
      ui.overEyebrow.textContent = 'ALL CLEAR';
      ui.overTitle.textContent = 'PERFECT 170!';
    } else if (reason === 'deadlock') {
      ui.overEyebrow.textContent = 'NO MOVES LEFT';
      ui.overTitle.textContent = '더 이상 조합 없음';
    } else {
      ui.overEyebrow.textContent = 'TIME UP';
      ui.overTitle.textContent = '시간 종료';
    }

    ui.finalScore.textContent = String(state.score);
    ui.newBestPill.hidden = !isNewBest;
    ui.finalSeed.textContent = `SEED #${state.seed}`;
    ui.finalRate.textContent = `${Math.round((state.score / Engine.TOTAL_CELLS) * 100)}%`;
    ui.finalTime.textContent = `${state.timeLeft.toFixed(1)}s`;
    ui.finalMaxClear.textContent = `${state.maxClear}개`;

    ui.gameoverOverlay.hidden = false;
  }

  function updateHud() {
    ui.hudScore.textContent = String(state.score);
    const t = Math.max(0, state.timeLeft);
    ui.hudTime.textContent = t.toFixed(1);
    ui.hudTime.classList.toggle('is-urgent', t <= 10);

    ui.timeFill.style.width = `${clamp((t / GAME_DURATION) * 100, 0, 100)}%`;
    ui.timeFill.classList.toggle('is-urgent', t <= 10);

    ui.hudMoves.textContent = `조합 ${state.validMoves}`;
    ui.hudMoves.classList.toggle('is-low', state.validMoves > 0 && state.validMoves <= 5);
    ui.hudSeed.textContent = `#${state.seed}`;
  }

  // O(1) 62% Inner Core Selection Math
  function computeCoreSelection(rx0, ry0, rx1, ry1) {
    const rect = drag.gridRect;
    const step = layout.cellSize + layout.gap;
    const inset = layout.cellSize * (1 - CORE_RATIO) * 0.5;
    const farEdge = layout.cellSize - inset;

    let vcMin = Math.ceil((rx0 - rect.left - farEdge) / step);
    let vcMax = Math.floor((rx1 - rect.left - inset) / step);
    let vrMin = Math.ceil((ry0 - rect.top - farEdge) / step);
    let vrMax = Math.floor((ry1 - rect.top - inset) / step);

    vcMin = Math.max(0, vcMin);
    vcMax = Math.min(layout.viewCols - 1, vcMax);
    vrMin = Math.max(0, vrMin);
    vrMax = Math.min(layout.viewRows - 1, vrMax);

    if (vcMin > vcMax || vrMin > vrMax) {
      return null;
    }

    const canon = Engine.viewRectToCanonical(vrMin, vcMin, vrMax, vcMax, layout.isTransposed);
    const sum = state.analyzer.rectSum(canon.r1, canon.c1, canon.r2, canon.c2);
    const count = state.analyzer.rectCount(canon.r1, canon.c1, canon.r2, canon.c2);

    if (count === 0) return null;
    return {
      cr1: canon.r1,
      cc1: canon.c1,
      cr2: canon.r2,
      cc2: canon.c2,
      sum,
      count,
    };
  }

  function clearHighlightedCells() {
    for (let i = 0; i < highlightedIndices.length; i++) {
      const el = cellEls[highlightedIndices[i]];
      if (el) el.classList.remove('is-selected', 'is-match', 'is-over');
    }
    highlightedIndices = [];
  }

  function clearDragVisuals() {
    drag.active = false;
    drag.pointerId = null;
    drag.selection = null;
    drag.wasExactTen = false;
    clearHighlightedCells();
    ui.dragBox.hidden = true;
    ui.dragBox.classList.remove('is-match', 'is-over');
    ui.sumBadge.hidden = true;
    ui.sumBadge.classList.remove('is-match', 'is-over');
  }

  function updateDragVisuals() {
    const rect = drag.gridRect;
    const pad = 10;
    const x1 = clamp(drag.startX, rect.left - pad, rect.right + pad);
    const y1 = clamp(drag.startY, rect.top - pad, rect.bottom + pad);
    const x2 = clamp(drag.currX, rect.left - pad, rect.right + pad);
    const y2 = clamp(drag.currY, rect.top - pad, rect.bottom + pad);

    const rx0 = Math.min(x1, x2);
    const ry0 = Math.min(y1, y2);
    const rx1 = Math.max(x1, x2);
    const ry1 = Math.max(y1, y2);

    const w = Math.max(4, rx1 - rx0);
    const h = Math.max(4, ry1 - ry0);

    ui.dragBox.hidden = false;
    ui.dragBox.style.left = `${rx0}px`;
    ui.dragBox.style.top = `${ry0}px`;
    ui.dragBox.style.width = `${w}px`;
    ui.dragBox.style.height = `${h}px`;

    const sel = computeCoreSelection(rx0, ry0, rx1, ry1);
    drag.selection = sel;

    clearHighlightedCells();

    if (!sel) {
      drag.wasExactTen = false;
      ui.dragBox.classList.remove('is-match', 'is-over');
      ui.sumBadge.hidden = true;
      return;
    }

    const isMatch = sel.sum === Engine.TARGET_SUM;
    const isOver = sel.sum > Engine.TARGET_SUM;

    if (isMatch && !drag.wasExactTen) {
      haptic(8);
    }
    drag.wasExactTen = isMatch;

    ui.dragBox.classList.toggle('is-match', isMatch);
    ui.dragBox.classList.toggle('is-over', isOver);

    const cellClass = isMatch ? 'is-match' : (isOver ? 'is-over' : 'is-selected');
    for (let r = sel.cr1; r <= sel.cr2; r++) {
      const rowOffset = r * Engine.CANONICAL_COLS;
      for (let c = sel.cc1; c <= sel.cc2; c++) {
        const idx = rowOffset + c;
        if (state.board[idx] > 0) {
          const el = cellEls[idx];
          if (el) {
            el.classList.add(cellClass);
            highlightedIndices.push(idx);
          }
        }
      }
    }

    // Floating sum badge positioned above drag box so thumb never hides it
    ui.sumBadge.hidden = false;
    ui.sumBadge.classList.toggle('is-match', isMatch);
    ui.sumBadge.classList.toggle('is-over', isOver);
    ui.sumBadge.textContent = isMatch ? `10 · ${sel.count}개` : String(sel.sum);

    const centerX = clamp((rx0 + rx1) * 0.5, 48, window.innerWidth - 48);
    let badgeY = ry0 - 44;
    if (badgeY < 56) {
      badgeY = Math.min(window.innerHeight - 40, ry1 + 12);
    }
    ui.sumBadge.style.left = `${centerX}px`;
    ui.sumBadge.style.top = `${badgeY}px`;
  }

  function commitSelection() {
    const sel = drag.selection;
    if (!sel || sel.sum !== Engine.TARGET_SUM) {
      clearDragVisuals();
      return;
    }

    let cleared = 0;
    for (let r = sel.cr1; r <= sel.cr2; r++) {
      const rowOffset = r * Engine.CANONICAL_COLS;
      for (let c = sel.cc1; c <= sel.cc2; c++) {
        const idx = rowOffset + c;
        if (state.board[idx] > 0) {
          state.board[idx] = 0;
          cleared += 1;
          const el = cellEls[idx];
          if (el) {
            el.classList.remove('is-selected', 'is-match', 'is-over');
            el.classList.add('is-empty');
          }
        }
      }
    }

    clearDragVisuals();

    if (cleared > 0) {
      state.score += cleared;
      if (cleared > state.maxClear) state.maxClear = cleared;
      haptic(cleared >= 3 ? [12, 18, 14] : 12);

      state.analyzer.rebuild();
      const scan = state.analyzer.scanValidMoves();
      state.validMoves = scan.count;
      updateHud();

      if (state.score >= Engine.TOTAL_CELLS) {
        endGame('perfect');
      } else if (state.validMoves === 0) {
        endGame('deadlock');
      }
    }
  }

  // Pointer event wiring on board stage
  ui.boardStage.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    if (drag.active) return;

    e.preventDefault();
    ui.boardStage.setPointerCapture(e.pointerId);

    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.gridRect = ui.boardGrid.getBoundingClientRect();
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.currX = e.clientX;
    drag.currY = e.clientY;
    drag.selection = null;
    drag.wasExactTen = false;

    updateDragVisuals();
  });

  ui.boardStage.addEventListener('pointermove', (e) => {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    drag.currX = e.clientX;
    drag.currY = e.clientY;
    updateDragVisuals();
  });

  function handlePointerEnd(e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    drag.currX = e.clientX;
    drag.currY = e.clientY;
    updateDragVisuals();
    commitSelection();
  }

  ui.boardStage.addEventListener('pointerup', handlePointerEnd);
  ui.boardStage.addEventListener('pointercancel', (e) => {
    if (drag.active && e.pointerId === drag.pointerId) {
      clearDragVisuals();
    }
  });

  // Responsive resize / orientation transpose without losing live game state
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const prevTransposed = layout.isTransposed;
      computeLayout();
      if (prevTransposed !== layout.isTransposed) {
        clearDragVisuals();
        renderBoardDOM();
      } else if (drag.active) {
        drag.gridRect = ui.boardGrid.getBoundingClientRect();
      }
    }, 60);
  });

  // Buttons
  ui.startBtn.addEventListener('click', () => startGame(urlSeed));
  ui.restartBtn.addEventListener('click', () => startGame(''));
  ui.retryNewBtn.addEventListener('click', () => startGame(''));
  ui.retrySameBtn.addEventListener('click', () => startGame(state.seed));

  // Main Timer Loop
  function tick(now) {
    if (state.mode === 'playing') {
      const dt = Math.min((now - state.lastTickTs) / 1000, 0.15);
      state.lastTickTs = now;
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      updateHud();

      if (state.timeLeft <= 0) {
        endGame('time');
      }
    } else {
      state.lastTickTs = now;
    }
    requestAnimationFrame(tick);
  }

  // Init preview board behind title overlay
  ui.bestScore.textContent = String(meta.bestScore);
  if (urlSeed) {
    ui.seedBanner.textContent = `지정 시드 #${urlSeed} 보드로 시작합니다`;
    ui.seedBanner.hidden = false;
  }
  initBoard(urlSeed);
  requestAnimationFrame(tick);
})();
